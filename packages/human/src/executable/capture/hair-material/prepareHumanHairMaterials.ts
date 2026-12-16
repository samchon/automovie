import type { AutoMovieHumanHairColor, IAutoMovieColor, IAutoMovieEncodePng } from "@automovie/interface";
import { AutoMovieRenderMaterial } from "@automovie/render";
import * as THREE from "three";

import { humanHairCoverage } from "../../../internal/hair-material/humanHairCoverage";
import { humanHairMaterial } from "../../../internal/hair-material/humanHairMaterial";
import { humanHairTint } from "../../../internal/hair-material/humanHairTint";
import type { IHumanHairMaterials } from "./IHumanHairMaterials";

/**
 * Borrow one immutable surface per requested colour and representation.
 * Configure one private binding once through Render, then share that
 * immutable map across tint clones. Shaved and direct-only captures allocate
 * no atlas. A new capture creates a new owner.
 */
export function prepareHumanHairMaterials(): IHumanHairMaterials {
  const cards: Map<AutoMovieHumanHairColor, THREE.MeshPhysicalMaterial> = new Map();
  const ribbons: Map<AutoMovieHumanHairColor, THREE.MeshPhysicalMaterial> = new Map();
  let texture: THREE.DataTexture | undefined;
  let builds: number = 0;
  let disposed: boolean = false;
  return {
    get(color: AutoMovieHumanHairColor, masked: boolean): THREE.MeshPhysicalMaterial {
      if (disposed) throw new Error("The hair materials have been disposed.");
      const surfaces: typeof cards = masked ? cards : ribbons;
      const found: THREE.MeshPhysicalMaterial | undefined = surfaces.get(color);
      if (found !== undefined) return found;
      const first: THREE.MeshPhysicalMaterial | undefined = surfaces.values().next().value;
      let material: THREE.MeshPhysicalMaterial;
      if (first === undefined) {
        material = AutoMovieRenderMaterial.build(humanHairMaterial(color, masked), (): THREE.DataTexture => {
          const image: IAutoMovieEncodePng.IProps = humanHairCoverage();
          texture = new THREE.DataTexture(image.pixels, image.width, image.height);
          ++builds;
          return texture;
        });
      } else {
        const tint: IAutoMovieColor = humanHairTint(color);
        material = first.clone();
        material.color.setRGB(tint.r, tint.g, tint.b);
      }
      surfaces.set(color, material);
      return material;
    },
    get textureBytes(): number { return texture?.image.data?.byteLength ?? 0; },
    get materialCount(): number { return cards.size + ribbons.size; },
    get coverageBuilds(): number { return builds; },
    dispose(): void {
      if (disposed) return;
      disposed = true;
      const failures: unknown[] = [];
      for (const surfaces of [cards, ribbons]) {
        for (const surface of surfaces.values()) {
          try { surface.dispose(); }
          catch (error) { failures.push(error); }
        }
        surfaces.clear();
      }
      try { texture?.dispose(); }
      catch (error) { failures.push(error); }
      texture = undefined;
      if (failures.length) throw new AggregateError(failures, "Hair resource disposal failed.");
    },
  };
}

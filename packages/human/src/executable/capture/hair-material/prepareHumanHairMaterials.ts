import type {
  AutoMovieHumanHairColor,
  IAutoMovieColor,
  IAutoMovieEncodePng,
} from "@automovie/interface";
import { AutoMovieRenderMaterial } from "@automovie/render";
import * as THREE from "three";

import { HUMAN_HAIR_MIXTURES } from "../../../internal/hair-material/HUMAN_HAIR_MIXTURES";
import { HUMAN_HAIR_SWATCHES } from "../../../internal/hair-material/HUMAN_HAIR_SWATCHES";
import { humanHairCoverage } from "../../../internal/hair-material/humanHairCoverage";
import { humanHairMaterial } from "../../../internal/hair-material/humanHairMaterial";
import { humanHairTint } from "../../../internal/hair-material/humanHairTint";
import type { IHumanHairMaterials } from "./IHumanHairMaterials";

/**
 * Borrow one immutable surface per requested colour and representation.
 * Configure one private binding once through Render, then share that
 * immutable map across tint clones. A mixture owns a second atlas, which its
 * cards and ribbons share. Shaved and unmixed direct-only captures allocate
 * no atlas. A new capture creates a new owner.
 */
export function prepareHumanHairMaterials(): IHumanHairMaterials {
  const cards: Map<AutoMovieHumanHairColor, THREE.MeshPhysicalMaterial> = new Map();
  const ribbons: Map<AutoMovieHumanHairColor, THREE.MeshPhysicalMaterial> = new Map();
  const shafts: Map<AutoMovieHumanHairColor, THREE.MeshPhysicalMaterial> = new Map();
  const atlases: Map<AutoMovieHumanHairColor | null, THREE.DataTexture> = new Map();
  let builds: number = 0;
  let disposed: boolean = false;

  /** Lend the atlas of one mixture, or the white one for null. */
  function atlas(mixture: AutoMovieHumanHairColor | null): THREE.DataTexture {
    let texture: THREE.DataTexture | undefined = atlases.get(mixture);
    if (texture === undefined) {
      const pair: (typeof HUMAN_HAIR_MIXTURES)[AutoMovieHumanHairColor] =
        mixture === null ? undefined : HUMAN_HAIR_MIXTURES[mixture];
      const image: IAutoMovieEncodePng.IProps = humanHairCoverage(
        pair === undefined
          ? undefined
          : [HUMAN_HAIR_SWATCHES[pair[0]], HUMAN_HAIR_SWATCHES[pair[1]]],
      );
      texture = new THREE.DataTexture(image.pixels, image.width, image.height);
      atlases.set(mixture, texture);
      ++builds;
    }
    return texture;
  }

  function get(
    color: AutoMovieHumanHairColor,
    masked: boolean,
  ): THREE.MeshPhysicalMaterial {
    if (disposed) throw new Error("The hair materials have been disposed.");
    const surfaces: typeof cards = masked ? cards : ribbons;
    const found: THREE.MeshPhysicalMaterial | undefined = surfaces.get(color);
    if (found !== undefined) return found;
    const mixture: AutoMovieHumanHairColor | null = HUMAN_HAIR_MIXTURES[color] === undefined
      ? null
      : color;
    const first: THREE.MeshPhysicalMaterial | undefined = mixture !== null ? undefined :
      [...surfaces].find((
        [dye]: [AutoMovieHumanHairColor, THREE.MeshPhysicalMaterial],
      ): boolean =>
        HUMAN_HAIR_MIXTURES[dye] === undefined)?.[1];
    let material: THREE.MeshPhysicalMaterial;
    if (first === undefined) {
      material = AutoMovieRenderMaterial.build(
        humanHairMaterial(color, masked), (): THREE.DataTexture => atlas(mixture),
      );
    } else {
      const tint: IAutoMovieColor = humanHairTint(color);
      material = first.clone();
      material.color.setRGB(tint.r, tint.g, tint.b);
    }
    surfaces.set(color, material);
    return material;
  }

  return {
    get,
    shaft(color: AutoMovieHumanHairColor): THREE.MeshPhysicalMaterial {
      if (HUMAN_HAIR_MIXTURES[color] === undefined) return get(color, false);
      if (disposed) throw new Error("The hair materials have been disposed.");
      let material: THREE.MeshPhysicalMaterial | undefined = shafts.get(color);
      if (material === undefined) {
        material = AutoMovieRenderMaterial.build(humanHairMaterial(color, false, false));
        shafts.set(color, material);
      }
      return material;
    },
    get textureBytes(): number {
      let bytes: number = 0;
      for (const texture of atlases.values())
        bytes += texture.image.data?.byteLength ?? 0;
      return bytes;
    },
    get materialCount(): number { return cards.size + ribbons.size + shafts.size; },
    get coverageBuilds(): number { return builds; },
    dispose(): void {
      if (disposed) return;
      disposed = true;
      const failures: unknown[] = [];
      for (const resources of [cards, ribbons, shafts, atlases]) {
        for (const resource of resources.values()) {
          try { resource.dispose(); } catch (error) { failures.push(error); }
        }
        resources.clear();
      }
      if (failures.length)
        throw new AggregateError(failures, "Hair resource disposal failed.");
    },
  };
}

import type { IAutoMovieMaterial, IAutoMovieTextureReference } from "@automovie/interface";
import { AutoMovieGeometryCanonicalJson } from "@automovie/geometry";
import { AutoMovieRenderMaterial } from "@automovie/render";
import * as THREE from "three";

import type { HumanHairColor } from "../../../internal/hair-material/HumanHairColor";
import { humanHairCardMaterial } from "../../../internal/hair-material/humanHairCardMaterial";
import { humanHairMaterial } from "../../../internal/hair-material/humanHairMaterial";
import type { IHumanHairAtlas, IHumanHairPicture } from "../../../internal/scalp-hair";
import type { IHumanHairMaterials } from "./IHumanHairMaterials";
import type { IHumanHairSurface } from "./IHumanHairSurface";
import { buildHumanHairTexture } from "./buildHumanHairTexture";

/**
 * Borrow one immutable surface per requested colour, for a head of strands or
 * for single shafts. A new capture creates a new owner.
 */
export function prepareHumanHairMaterials(): IHumanHairMaterials {
  const surfaces: Map<string, THREE.MeshPhysicalMaterial> = new Map();
  let disposed: boolean = false;

  function borrow(color: HumanHairColor, strands: boolean): THREE.MeshPhysicalMaterial {
    check();
    const key: string = AutoMovieGeometryCanonicalJson.canonicalize([strands, color]);
    let material: THREE.MeshPhysicalMaterial | undefined = surfaces.get(key);
    if (material === undefined) {
      material = AutoMovieRenderMaterial.build(humanHairMaterial(color, strands));
      material.vertexColors = strands;
      surfaces.set(key, material);
    }
    return material;
  }

  function check(): void {
    if (disposed) throw new Error("The hair materials have been disposed.");
  }

  function paint(surface: IAutoMovieMaterial, pictures: Record<string, IHumanHairPicture>): IHumanHairSurface {
    check();
    const textures: Record<string, THREE.DataTexture> = {};
    for (const [name, picture] of Object.entries(pictures)) textures[name] = buildHumanHairTexture(picture);
    const material: THREE.MeshPhysicalMaterial = AutoMovieRenderMaterial.build(
      surface, ({ asset }: IAutoMovieTextureReference): THREE.Texture | undefined => textures[asset],
    );
    // The mesh carries the shade of its place, and the picture that of each hair.
    material.vertexColors = true;
    let released = false;
    return {
      material,
      dispose(): void {
        if (released) return;
        released = true;
        const failures: unknown[] = [];
        for (const resource of [material, ...Object.values(textures)]) {
          try { resource.dispose(); } catch (error) { failures.push(error); }
        }
        if (failures.length) throw new AggregateError(failures, "Hair card disposal failed.");
      },
    };
  }

  return {
    strands: (color: HumanHairColor): THREE.MeshPhysicalMaterial => borrow(color, true),
    shaft: (color: HumanHairColor): THREE.MeshPhysicalMaterial => borrow(color, false),
    cards: (
      id: "hair.cards" | "hair.core" | "hair.strokes",
      color: HumanHairColor,
      { size, shade, flow }: Pick<IHumanHairAtlas, "flow" | "shade" | "size">,
    ): IHumanHairSurface => paint(humanHairCardMaterial(id, color, { shade: "shade", flow: "flow" }), {
      shade: { width: size, height: size, shade }, flow: { width: size, height: size, shade: flow },
    }),
    get materialCount(): number { return surfaces.size; },
    dispose(): void {
      if (disposed) return;
      disposed = true;
      const failures: unknown[] = [];
      for (const surface of surfaces.values()) {
        try { surface.dispose(); } catch (error) { failures.push(error); }
      }
      surfaces.clear();
      if (failures.length)
        throw new AggregateError(failures, "Hair resource disposal failed.");
    },
  };
}

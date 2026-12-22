import type { AutoMovieHumanHairColor } from "@automovie/interface";
import { AutoMovieRenderMaterial } from "@automovie/render";
import type * as THREE from "three";

import { humanHairMaterial } from "../../../internal/hair-material/humanHairMaterial";
import type { IHumanHairMaterials } from "./IHumanHairMaterials";

/**
 * Borrow one immutable surface per requested colour, for a head of strands or
 * for single shafts. A new capture creates a new owner.
 */
export function prepareHumanHairMaterials(): IHumanHairMaterials {
  const surfaces: Map<string, THREE.MeshPhysicalMaterial> = new Map();
  let disposed: boolean = false;

  function borrow(color: AutoMovieHumanHairColor, strands: boolean): THREE.MeshPhysicalMaterial {
    if (disposed) throw new Error("The hair materials have been disposed.");
    const key: string = `${strands ? "strands" : "shaft"} ${color}`;
    let material: THREE.MeshPhysicalMaterial | undefined = surfaces.get(key);
    if (material === undefined) {
      material = AutoMovieRenderMaterial.build(humanHairMaterial(color, strands));
      material.vertexColors = strands;
      surfaces.set(key, material);
    }
    return material;
  }

  return {
    strands: (color: AutoMovieHumanHairColor): THREE.MeshPhysicalMaterial => borrow(color, true),
    shaft: (color: AutoMovieHumanHairColor): THREE.MeshPhysicalMaterial => borrow(color, false),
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

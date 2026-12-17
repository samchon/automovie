import type {
  IAutoMovieModelShapeGrowth,
  IAutoMovieVector3,
} from "@automovie/interface";

import { readGeometryFailureReason } from "../../geometry-result/readGeometryFailureReason";
import type { IPlantingLimb } from "../../planting-mesh/IPlantingLimb";
import { meshPlantingWood } from "../../planting-mesh/meshPlantingWood";
import type { IModelForm } from "../IModelForm";
import type { IModelGrownLimb } from "./IModelGrownLimb";
import { growModelLimbs } from "./growModelLimbs";

/**
 * The drawn wood of a grown plant: each limb of {@link growModelLimbs} swept by
 * the service that draws a planting's. A limb starts on the axis of the one that
 * bears it and is no thicker, so its first ring lies inside that one.
 *
 * @throws {Error} If the plant cannot grow or be drawn.
 */
export function formModelGrowth(shape: IAutoMovieModelShapeGrowth): IModelForm {
  const growth: IModelGrownLimb[] = growModelLimbs(shape);
  const limbs: IPlantingLimb[] = growth.map(
    ({ key, parent, level, sides, rings }: IModelGrownLimb): IPlantingLimb => {
      const points: IAutoMovieVector3[] = rings.map((ring) => ring.position);
      const radii: number[] = rings.map((ring) => ring.radius);
      return {
        branches: [
          {
            id: String(key),
            parent: parent === null ? null : String(parent),
            level,
            start: points[0]!,
            end: points.at(-1)!,
            radiusStart: radii[0]!,
            radiusEnd: radii.at(-1)!,
            pruned: false,
          },
        ],
        sides,
        points,
        radii,
        rooted: parent === null,
      };
    },
  );
  const count = { vertices: 0, triangles: 0 };
  for (const { sides, points, rooted } of limbs) {
    const ends: number = rooted ? 2 : 1;
    count.vertices += points.length * (sides + 1) + ends * sides;
    count.triangles += 2 * sides * (points.length - 1) + ends * (sides - 2);
  }
  const mesh = meshPlantingWood(limbs, count);
  if (!mesh.success) throw new Error(readGeometryFailureReason(mesh));
  return {
    solids: [],
    drawn: { type: "mesh", mesh: mesh.value },
    surface: null,
    nested: null,
    growth,
  };
}

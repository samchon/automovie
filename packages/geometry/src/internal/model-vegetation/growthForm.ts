import type { IAutoMovieVector2, IAutoMovieVector3 } from "@automovie/interface";

import { meshOf } from "../mesh-building/meshOf";
import type { IModelForm } from "../model-form/IModelForm";
import { rotateVector } from "../rotation/quaternion/rotateVector";
import type { IGrowthEnvelope } from "./IGrowthEnvelope";
import type { IGrowthRule } from "./IGrowthRule";
import { fitGrowth } from "./fitGrowth";
import { growthPlan } from "./growthPlan";
import { growthTwigs } from "./growthTwigs";
import { holdGrowthSize } from "./holdGrowthSize";
import { plantForm } from "./plantForm";

const UNIT_X: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
const UNIT_Z: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };

/**
 * Draw every limb of a growth round, as one skin from its base to its end.
 *
 * @param tell Hears what of the rule the growth cannot keep. Without it that throws.
 * @param envelope What the growth is trimmed to.
 */
export function growthForm(
  rule: IGrowthRule,
  tell: (field: string, reason: string) => void = (_field, reason) => {
  throw new RangeError(reason);
},
  envelope?: IGrowthEnvelope,
): IModelForm {
  // A section has a ring of three sides and its seam, or runs out to a point.
  growthPlan(rule, { vertices: 4, indices: 9 });
  const grown: fitGrowth.IFitted = fitGrowth(rule, tell, envelope);
  if (!grown.wood.length)
    throw new RangeError("No limb of the growth is left at its age and in its form");
  const rings: (readonly IAutoMovieVector2[])[] = new Array<readonly IAutoMovieVector2[]>(
    grown.wood.length,
  );
  let vertices: number = 0;
  let corners: number = 0;
  for (let l: number = 0; l < grown.wood.length; ++l) {
    const limb = grown.wood[l]!;
    const directions: readonly IAutoMovieVector2[] = grown.ring(limb);
    rings[l] = directions;
    const sides: number = directions.length;
    const pointed: boolean = !limb.rows.at(-1)!.radius;
    vertices +=
      (limb.rows.length -
      1) * (sides +
      1) + (pointed ? 1 : sides + 1);
    corners += sides * (6 * (limb.rows.length - 1) - (pointed ? 3 : 0));
  }
  holdGrowthSize(vertices, corners);
  const positions: number[] = [];
  const indices: number[] = [];
  const uvs: number[] = [];
  const seams: number[][] = [];
  for (let l: number = 0; l < grown.wood.length; ++l) {
    const limb = grown.wood[l]!;
    const directions: readonly IAutoMovieVector2[] = rings[l]!;
    const n: number = directions.length;
    const lastRow: number = limb.rows.length - 1;
    let previous: number = 0;
    for (let i: number = 0; i < limb.rows.length; ++i) {
      const { translation, rotation, radius } = limb.rows[i]!;
      const first: number = positions.length / 3;
      const centre = grown.metres(translation);
      const rowV: number = i / lastRow;
      if (radius) {
        seams.push([first, first + n]);
        const r: number = radius * grown.thickness;
        const ex: IAutoMovieVector3 = rotateVector(rotation, UNIT_X);
        const ez: IAutoMovieVector3 = rotateVector(rotation, UNIT_Z);
        const rxX: number = ex.x * r;
        const rxY: number = ex.y * r;
        const rxZ: number = ex.z * r;
        const rzX: number = ez.x * r;
        const rzY: number = ez.y * r;
        const rzZ: number = ez.z * r;
        for (let j: number = 0; j <= n; ++j) {
          const d: IAutoMovieVector2 = directions[j === n ? 0 : j]!;
          positions.push(
            centre.x + d.x * rxX + d.y * rzX,
            centre.y + d.x * rxY + d.y * rzY,
            centre.z + d.x * rxZ + d.y * rzZ,
          );
          uvs.push(j / n, rowV);
        }
      } else {
        positions.push(centre.x, centre.y, centre.z);
        uvs.push(0, rowV);
      }
      if (i) for (let j: number = 0; j < n; ++j) {
        const base: number = previous + j;
        const top: number = radius ? first + j : first;
        indices.push(base, top, base + 1);
        if (radius) indices.push(base + 1, top, top + 1);
      }
      previous = first;
    }
  }
  return {
    ...plantForm(meshOf(positions, indices, uvs, seams)),
    twigs: growthTwigs(grown),
  };
}

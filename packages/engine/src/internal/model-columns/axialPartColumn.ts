import type {
  AutoMovieHumanoidBone,
  IAutoMovieModelColumn,
  IAutoMovieModelPart,
  IAutoMovieVector3,
} from "@automovie/interface";

import { axialPartHeight } from "./axialPartHeight";
import { axialSolidOfShape } from "./axialSolidOfShape";
import type { IAxialSolid } from "./IAxialSolid";
import { UNIT_SCALE } from "./UNIT_SCALE";

/**
 * The column one part fills on its model's axis, or `null` when it fills none.
 *
 * A part's own scale is applied rather than refused, because a scaled part is
 * still a solid: each horizontal reach is stretched by its own factor and the
 * disc inside the result is the narrower of the two, while a mirrored part
 * occupies exactly what its unmirrored twin did. That is also what makes one
 * reading at the end enough: a nonpositive dimension or a scale that erases one
 * arrives here as a column with nothing inside it.
 */
export function axialPartColumn(
  part: IAutoMovieModelPart,
  heights: ReadonlyMap<AutoMovieHumanoidBone, number>,
): IAutoMovieModelColumn | null {
  const solid: IAxialSolid | null = axialSolidOfShape(part.geometry);
  if (solid === null) return null;
  const base: number | null = axialPartHeight(part, heights);
  if (base === null) return null;
  const scale: IAutoMovieVector3 =
    part.transform === null ? UNIT_SCALE : part.transform.scale;

  const radius: number = Math.min(
    solid.across * Math.abs(scale.x),
    solid.deep * Math.abs(scale.z),
  );
  const centre: number = base + solid.centre * scale.y;
  const half: number = solid.half * Math.abs(scale.y);
  const bottom: number = centre - half;
  const top: number = centre + half;
  return radius > 0 && half > 0 ? { radius, bottom, top } : null;
}

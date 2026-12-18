import type {
  IAutoMovieModelConnection,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareLocalDirection } from "../rigid-transforms/rigidTransform/prepareLocalDirection";
import { preparePoint } from "../rigid-transforms/rigidTransform/preparePoint";
import { addScaled } from "../vectors/vector3/addScaled";
import { dot } from "../vectors/vector3/dot";
import { length } from "../vectors/vector3/length";
import { normalize } from "../vectors/vector3/normalize";
import { scale } from "../vectors/vector3/scale";
import { subtract } from "../vectors/vector3/subtract";
import type { IModelContext } from "./IModelContext";
import type { IModelSolid } from "./IModelSolid";
import { castModelSupport } from "./castModelSupport";
import { placeModelPart } from "./properties/placeModelPart";
import { supportModelSolid } from "./shapes/supportModelSolid";

/** A solid's point in the model farthest along a direction. */
type ModelSupport = (direction: IAutoMovieVector3) => IAutoMovieVector3;

/**
 * How far parts move along a direction to come back from outside and stop at a
 * gap from others.
 *
 * Each pair of solids is cast as `cast_shapes_support_map_support_map` of Parry
 * `b3c3584ce9` (`src/query/shape_cast/shape_cast_support_map_support_map.rs`)
 * does, the one that stays rounded by the gap, and the first contact of all pairs
 * counts as in `shape_cast_composite_shape_shape.rs`. Each cast starts where the
 * two solids' extents along the direction part.
 *
 * @param moving The placed parts that move together.
 * @returns The shift that puts them there, metres along the unit direction, with
 *   that direction.
 * @throws {Error} If the direction or gap is invalid, a part has no solid or the
 *   parts never meet.
 */
export function clearModelParts(
  context: IModelContext,
  { parts, toward: stated, gap }: IAutoMovieModelConnection.IClear,
  moving: readonly string[],
): { readonly toward: IAutoMovieVector3; readonly shift: number } {
  const toward: IAutoMovieVector3 = normalize(stated);
  if (!(length(toward) > 0))
    throw new Error("it clears along a finite direction of nonzero length");
  if (!(gap >= 0 && gap < Infinity))
    throw new Error(`a gap of ${gap} m is no distance to keep`);
  const back: IAutoMovieVector3 = scale(toward, -1);
  const stays: readonly ModelSupport[] = supportsOf(context, parts);
  let shift: number = -Infinity;
  for (const move of supportsOf(context, moving))
    for (const stay of stays) {
      const outside: number =
        dot(stay(toward), toward) + gap - dot(move(back), toward);
      const reach: number | null = castModelSupport(
        (direction: IAutoMovieVector3): IAutoMovieVector3 =>
          subtract(
            addScaled(stay(direction), direction, gap),
            move(scale(direction, -1)),
          ),
        scale(toward, outside),
        back,
      );
      if (reach !== null) shift = Math.max(shift, outside - reach);
    }
  if (shift === -Infinity)
    throw new Error(
      `it passes beside ${parts.map((name) => `"${name}"`).join(", ")} and never meets the gap`,
    );
  return { toward, shift };
}

function supportsOf(
  context: IModelContext,
  names: readonly string[],
): ModelSupport[] {
  return names.flatMap((name: string): ModelSupport[] => {
    const { solids } = placeModelPart(context, name);
    if (solids.length === 0)
      throw new Error(`"${name}" has no solid to keep a gap from`);
    return solids.map(
      ([solid, frame]: readonly [
        IModelSolid,
        IAutoMovieRigidTransform,
      ]): ModelSupport => {
        const point = preparePoint(frame);
        const local = prepareLocalDirection(frame);
        return (direction: IAutoMovieVector3): IAutoMovieVector3 =>
          point(supportModelSolid(solid, local(direction)));
      },
    );
  });
}

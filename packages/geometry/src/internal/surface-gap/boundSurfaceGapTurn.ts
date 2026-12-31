import type { IAutoMovieVector3 } from "@automovie/interface";

import { inverse } from "../rotation/quaternion/inverse";
import { rotateVector } from "../rotation/quaternion/rotateVector";
import { length } from "../vectors/vector3/length";
import { subtract } from "../vectors/vector3/subtract";
import type { ISurfaceGapBody } from "./ISurfaceGapBody";
import type { ISurfaceGapTurn } from "./ISurfaceGapTurn";
import type { ISurfaceGapWorkspace } from "./ISurfaceGapWorkspace";
import { boundConvexTurn } from "./boundConvexTurn";
import { boundMeshTurn } from "./boundMeshTurn";

/**
 * Bound how far the nearest normal of a surface turns while a ball goes along a way, and up to where one feature alone is the nearest.
 *
 * The radius of the ball is not asked, because it changes no normal. The gap at any place is what the centre
 * keeps from the surface less the radius, so it lies between `least` and `most` less the radius.
 *
 * The way is straight, or lies beside a straight one. An arc is cut into chords, and `beside` is how far it leaves
 * the chord at the same share of the time. The answer then holds for every curve through such places. It
 * counts each feature that can be the nearest beside the chord, though it is the nearest nowhere on it, and by
 * how much such a place turns the normal of an edge or a corner. `least` and `most` hold that length already.
 *
 * Triangles count as they are drawn, flat with sharp edges, and from both sides. So the normal points to the
 * centre, also in a closed mesh. Each place where another feature takes over, and each tie, is found from
 * all triangles that can be the nearest anywhere on the way. Ties within rounding count as ties.
 *
 * The triangles of a ground can stand for a curved one beside them, whose normal `ground` bounds.
 *
 * Convex parts are read at both ends of the way alone. A change is then an early bound without a share by
 * which it is certain, and shorter ways give narrower bounds.
 *
 * @param from Centre of the ball at the begin, in the frame that places the surface.
 * @param to Centre at the end of the way.
 * @param work Made by `createSurfaceGapWorkspace` for this surface among others.
 * @param beside Metres by which the centre lies beside the straight way at any share, at most. Without a limit
 *   nothing is proved, and only `normal` is told.
 */
export function boundSurfaceGapTurn(
  surface: ISurfaceGapBody,
  from: IAutoMovieVector3,
  to: IAutoMovieVector3,
  work: ISurfaceGapWorkspace,
  beside: number = 0,
): ISurfaceGapTurn {
  if (beside === Infinity)
    return {
      normal: boundSurfaceGapTurn(surface, from, from, work).normal, turn: Math.PI, ground: null,
      alone: { from: 0, to: 0, turn: Math.PI }, change: { type: "open", by: null }, least: 0, most: Infinity,
    };
  if (surface.cores) return boundConvexTurn(surface, from, to, work, beside);
  const { frame, local } = surface;
  if (!frame || !local) return boundMeshTurn(surface, from, to, 0, beside);
  const back = inverse(frame.rotation);
  const carry = (point: IAutoMovieVector3): IAutoMovieVector3 => rotateVector(back, subtract(point, frame.position));
  // A difference, a turn of two cross products and the length of the quaternion.
  const error: number = 32 * (Number.EPSILON * (length(from) + length(to) + length(frame.position)) + Number.MIN_VALUE);
  const turn: ISurfaceGapTurn = boundMeshTurn(local, carry(from), carry(to), error, beside);
  return { ...turn, normal: turn.normal && rotateVector(frame.rotation, turn.normal) };
}

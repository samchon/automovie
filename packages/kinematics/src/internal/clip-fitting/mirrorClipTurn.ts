import type { IAutoMovieQuaternion } from "@automovie/interface";

/**
 * A turn as it is seen from axes that are mirrored along `+X`.
 *
 * @param mirror -1 for mirrored axes. For 1 the turn stays as it is.
 */
export function mirrorClipTurn(
  turn: IAutoMovieQuaternion,
  mirror: number,
): IAutoMovieQuaternion {
  return mirror > 0 ? turn : { x: turn.x, y: -turn.y, z: -turn.z, w: turn.w };
}

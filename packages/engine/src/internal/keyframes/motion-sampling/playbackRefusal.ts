import type { IAutoMovieEngineRefusal } from "../../../motion/IAutoMovieEngineRefusal";

/** A playback refusal of one axis with no feasible range. */
export function playbackRefusal<Kind extends string>(
  type: Kind,
  axis: string,
  value: number,
  fix: string,
): IAutoMovieEngineRefusal<Kind> {
  return { success: false, type, axis, value, feasible: null, fix };
}

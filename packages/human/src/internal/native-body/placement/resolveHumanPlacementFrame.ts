import type { IAutoMovieHumanSegmentFrame } from "@automovie/interface";

/**
 * Look up one resolved segment frame by name, refusing segments absent from
 * the frame map (`Derived`: direct lookup on the forward-kinematics frame map).
 */
export function resolveHumanPlacementFrame(
  name: string,
  frames: ReadonlyMap<string, IAutoMovieHumanSegmentFrame>,
): IAutoMovieHumanSegmentFrame {
  const found: IAutoMovieHumanSegmentFrame | undefined = frames.get(name);
  if (found === undefined) throw new Error("placement has no segment " + name);
  return found;
}

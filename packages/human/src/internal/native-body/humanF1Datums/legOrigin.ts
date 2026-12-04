import type { AutoMovieVector3Tuple, IAutoMovieHumanSegmentFrame } from "@automovie/interface";

export function legOrigin(frames: ReadonlyMap<string, IAutoMovieHumanSegmentFrame>): AutoMovieVector3Tuple {
  const femur: IAutoMovieHumanSegmentFrame | undefined = frames.get("femur");
  if (femur === undefined) throw new Error("the leg's path origin needs the femur's frame");
  return femur.origin;
}

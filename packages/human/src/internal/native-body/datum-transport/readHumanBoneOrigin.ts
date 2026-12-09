import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanSegmentFrame,
} from "@automovie/interface";

/**
 * Read a skeletal bone-datum origin directly from its owning segment frame
 * without applying any soft-tissue scaling (`Derived`: ISB joint centre).
 */
export function readHumanBoneOrigin(
  frames: ReadonlyMap<string, IAutoMovieHumanSegmentFrame>,
  segmentName: string,
): AutoMovieVector3Tuple {
  const frame: IAutoMovieHumanSegmentFrame | undefined = frames.get(
    segmentName,
  );
  if (frame === undefined)
    throw new Error("bone origin requires segment frame " + segmentName);
  return frame.origin;
}

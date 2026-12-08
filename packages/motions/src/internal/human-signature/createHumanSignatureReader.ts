import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanSignature,
} from "@automovie/interface";

/** A reader of one performer. */
export function createHumanSignatureReader(
  motion: IAutoMovieMotionHumanSignature.IMotion,
  subject: string,
  body: IAutoMovieMotionHumanBody,
  yaw: number,
): IAutoMovieMotionHumanSignature.IReader {
  return { motion, subject, body, yaw };
}

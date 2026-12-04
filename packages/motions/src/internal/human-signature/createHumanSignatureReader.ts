import type { IAutoMovieMotionHumanBody, IAutoMovieMotionHumanSignature } from "@automovie/interface";

/**
 * A reader of one performer.
 *
 * @param motion The performance, or any motion that displays bones.
 * @param subject The performer.
 * @param body Their body.
 * @param yaw The heading their forward is read along, degrees.
 * @returns The reader.
 */
export function createHumanSignatureReader(
  motion: IAutoMovieMotionHumanSignature.IMotion,
  subject: string,
  body: IAutoMovieMotionHumanBody,
  yaw: number,
): IAutoMovieMotionHumanSignature.IReader {
  return { motion, subject, body, yaw };
}

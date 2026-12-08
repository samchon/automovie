import type {
  IAutoMovieMotionHumanSignature,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

/** The performer's bones at a film second. */
export function prepareHumanSignatureBones(
  reader: IAutoMovieMotionHumanSignature.IBones,
): (t: number) => IAutoMovieResolvedBones {
  const { motion, subject }: IAutoMovieMotionHumanSignature.IBones = reader;
  return motion.bones(subject);
}

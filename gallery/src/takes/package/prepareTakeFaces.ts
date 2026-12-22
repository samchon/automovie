import type {
  IAutoMovieCompilerMotion,
  IAutoMoviePerformanceReader,
} from "@automovie/interface";

import type { ITake } from "../structures/ITake";
import { readTakeFaceFrame } from "./readTakeFaceFrame";

/**
 * Record every figure's face on the frame grid of one take.
 *
 * Every figure has a row at every frame, empty at rest, so recordings at two
 * rates hold the same subjects even when only one of them meets a blink.
 *
 * @param expression The compiler's `motion.author.expression`.
 * @param figures The figures, in the take's order.
 * @returns The growing tracks, and the port that adds one frame to each.
 */
export function prepareTakeFaces(
  expression: IAutoMovieCompilerMotion["author"]["expression"],
  figures: readonly { readonly subject: string }[],
): prepareTakeFaces.IRecorder {
  const tracks: (ITake.IFace & { frames: ITake.IFaceFrame[] })[] = figures.map(
    ({ subject }) => ({ subject, frames: [] }),
  );
  return {
    tracks,
    sample(
      performers: readonly Pick<IAutoMoviePerformanceReader.ISubject, "id" | "motion">[],
    ): void {
      const motions = new Map(performers.map(({ id, motion }) => [id, motion]));
      for (const { subject, frames } of tracks)
        frames.push(readTakeFaceFrame(expression, motions.get(subject) ?? null));
    },
  };
}
export namespace prepareTakeFaces {
  /** The faces of one recording. */
  export interface IRecorder {
    /** One track per figure, a frame longer after each sample. */
    readonly tracks: readonly ITake.IFace[];

    /** Add the frame that the performers show. */
    sample(
      performers: readonly Pick<IAutoMoviePerformanceReader.ISubject, "id" | "motion">[],
    ): void;
  }
}

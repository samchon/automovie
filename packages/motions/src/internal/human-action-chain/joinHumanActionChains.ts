import { AutoMovieCoreChain } from "@automovie/core";
import type {
  IAutoMovieChain,
  IAutoMovieComposition,
  IAutoMovieMotionHumanPlaying,
} from "@automovie/interface";

import type { AutoMovieMotionHumanChain } from "../../primitives/human/chain/AutoMovieMotionHumanChain";

/** Join each distinct performer's prefix before their shared act. */
export function joinHumanActionChains<Params extends readonly object[]>(
  parts: {
    readonly [Index in keyof Params]: AutoMovieMotionHumanChain.IPart<
      Params[Index]
    >;
  },
  play: (
    subject: string,
    playing: IAutoMovieMotionHumanPlaying<Params[number]>,
  ) => IAutoMovieComposition,
): IAutoMovieChain {
  const cast: readonly string[] = parts.map(
    (part: AutoMovieMotionHumanChain.IPart<Params[number]>): string =>
      part.chain.subject,
  );
  if (
    cast.some(
      (subject: string, index: number): boolean =>
        cast
          .slice(0, index)
          .some((before: string): boolean => before === subject),
    )
  )
    throw new Error(
      `one person takes two parts of an act: ${cast.join(", ")}`,
    );
  return new AutoMovieCoreChain({
    type: "sequence",
    parts: [
      {
        type: "parallel",
        parts: parts.map(
          (
            part: AutoMovieMotionHumanChain.IPart<Params[number]>,
          ): IAutoMovieComposition => part.chain.node,
        ),
      },
      {
        type: "parallel",
        parts: parts.map(
          (
            part: AutoMovieMotionHumanChain.IPart<Params[number]>,
            index: number,
          ): IAutoMovieComposition => play(cast[index]!, part.playing),
        ),
      },
    ],
  });
}

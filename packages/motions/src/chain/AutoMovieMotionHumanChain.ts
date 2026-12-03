import { AutoMovieEngineChain } from "@automovie/engine";
import type {
  IAutoMovieChain,
  IAutoMovieComposition,
  IAutoMovieMotionHumanPlaying,
} from "@automovie/interface";

import { AutoMovieMotionHumanChainCore } from "./AutoMovieMotionHumanChainCore";

/**
 * One performer's acts in order, each a template function handed to `play`.
 * Appending an act returns a new chain.
 *
 *   const take = AutoMovieMotionHumanChain.subject("alice")
 *     .play({ name: "walk", template: AutoMovieMotionHumanGait.walk, params: { to } })
 *     .play({ name: "stand", template: AutoMovieMotionHumanEveryday.stand, params: { hold: 1 } });
 *
 * Modeled on three.js `AnimationMixer.clipAction(clip)`: what plays is handed
 * over where it plays, never looked up by name.
 */
export class AutoMovieMotionHumanChain extends AutoMovieMotionHumanChainCore {
  /**
   * An empty chain of one performer.
   *
   * @param subject The performer's id.
   * @returns The chain.
   */
  public static subject(subject: string): AutoMovieMotionHumanChain {
    return new AutoMovieMotionHumanChain(subject, {
      type: "sequence",
      parts: [],
    });
  }

  /**
   * Join several performers' chains by an act they do together: every one plays
   * their part once all the chains have ended.
   *
   * @param parts Each performer's chain and the part they play, in the order
   *   the parts are placed. Each part carries its template's own parameters.
   * @returns The joined chain.
   * @throws {Error} When one person takes two parts.
   */
  public static together<Params extends readonly object[]>(
    parts: {
      readonly [Index in keyof Params]: AutoMovieMotionHumanChain.IPart<
        Params[Index]
      >;
    },
  ): IAutoMovieChain {
    const cast: readonly string[] = parts.map(
      (part: AutoMovieMotionHumanChain.IPart<Params[number]>): string =>
        part.chain.subject,
    );
    if (
      cast.some(
        (subject: string, i: number): boolean =>
          cast
            .slice(0, i)
            .some((before: string): boolean => before === subject),
      )
    )
      throw new Error(
        `one person takes two parts of an act: ${cast.join(", ")}`,
      );
    return new AutoMovieEngineChain({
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
            ): IAutoMovieComposition =>
              AutoMovieMotionHumanChain.subject(cast[index]!).play(
                part.playing,
              ).node,
          ),
        },
      ],
    });
  }
}

/** Contracts of {@link AutoMovieMotionHumanChain}. */
export namespace AutoMovieMotionHumanChain {
  /** One performer's part of an act done together. */
  export interface IPart<Params extends object = object> {
    /** Their chain so far. */
    chain: AutoMovieMotionHumanChainCore;

    /** What they play. */
    playing: IAutoMovieMotionHumanPlaying<Params>;
  }
}

import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedCuts,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanCustody } from "../authoring/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanCut } from "../authoring/AutoMovieMotionHumanCut";
import { AutoMovieMotionHumanPhases } from "../authoring/AutoMovieMotionHumanPhases";

/** Toss juggling on an authored action clock. */
export namespace AutoMovieMotionHumanJuggling {
  /** A siteswap pattern and the time set aside to enter and perform it. */
  export interface IParams extends Omit<
    IAutoMovieMotionHumanCustody.IJuggle,
    "phases" | "start"
  > {
    /** Seconds before the first throw. */
    prepare: number;

    /** Seconds from the first throw through the final catch or release. */
    perform: number;
  }

  /**
   * Juggle staged props across both hands.
   *
   * Name the held props in first-release order. The first throw is at
   * `juggling`. The siteswap keeps its own throw and catch cues. The decisive
   * `relax` cue and the cut are at the end of the authored juggling window.
   *
   * @param context The performer, staged props, pattern and phase lengths.
   * @returns The prepared hand course, launches and catches.
   * @throws {AutoMovieMotionHumanRefusal} For unordered phases, an invalid
   *   siteswap, mismatched entry custody or a pattern that cannot fit the clock.
   * @mechanics delegated
   */
  export function juggle(
    context: IAutoMovieMotionHumanActionContext<IParams>,
  ): IAutoMovieMotionHumanPrepared {
    const { prepare, perform, ...pattern }: IParams = context.params;
    const phases: IAutoMovieMotionHumanPhases<
      "start" | "prepare" | "juggling" | "end" | "relax"
    > = AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "prepare", length: prepare, fixed: true, event: false },
        { name: "juggling", length: perform, fixed: true, event: false },
      ],
      names: { end: "relax" },
    });
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      family: "juggle",
      phases,
      base: AutoMovieMotionHumanBase.entered(context, { phases }),
      parts: [
        AutoMovieMotionHumanCustody.juggle(context, {
          ...pattern,
          phases,
          start: "juggling",
        }),
      ],
      decisive: "relax",
      interrupts: CUTS,
    });
  }
}

const CUTS: IAutoMovieMotionHumanPreparedCuts = AutoMovieMotionHumanCut.table({
  rows: [
    { target: "stand", window: "fromRelax", blend: "smooth" },
    { target: "juggle", window: "fromRelax", blend: "smooth" },
  ],
});

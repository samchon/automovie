import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanSit,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanCut,
  AutoMovieMotionHumanPhases,
} from "../authoring";

/** Transitions from standing onto a seat. */
export namespace AutoMovieMotionHumanSeatedTransitions {
  /**
   * Lowers the performer onto a chair, bench or stool and holds the seat.
   *
   * Face within 20 degrees of the seat's heading. The trunk flexes forward
   * as the hips lower, following the stand-to-sit phases measured by Kralj,
   * Jaeger and Munih (1990). The seating command uses a provisional contact
   * at 75% of the descent and keeps the authored hold in seconds.
   * The same command mounts a high or astride seat on its own fitted clock.
   *
   * `commit` closes the cut to `stand`. `seatContact` opens the cut to
   * `rise` and begins seat bearing. `seated` opens the cut to `shift`.
   *
   * @param context The entered performer, seat and seated posture options.
   * @returns Seat and limb supports on the fitted clock, ending seated.
   * @throws {AutoMovieMotionHumanRefusal} When the seat is too low or out of
   *   reach, the entry faces too far aside, a requested lean lacks a backrest,
   *   or the hold cannot accommodate the requested leg posture.
   * @see https://doi.org/10.1016/0021-9290(90)90005-N
   */
  export function sit(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSit.IParams>,
  ): IAutoMovieMotionHumanPrepared {
    const seating: IAutoMovieMotionHumanBase.IPreparedSeating =
      AutoMovieMotionHumanBase.prepareSeating(context, context.params);
    const phases: IAutoMovieMotionHumanPhases<"sit" | "start" | "end"> =
      AutoMovieMotionHumanPhases.sequence(context, {
        phases: [{ name: "sit", length: seating.end, fixed: true, event: false }],
      });
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base: seating.part,
      parts: [],
      interrupts: AutoMovieMotionHumanCut.table({
        rows: [
          {
            target: "stand",
            window: { start: 0, end: "commit" },
            blend: "deliberate",
          },
          {
            target: "rise",
            window: { start: "seatContact", end: 1 },
            blend: "deliberate",
          },
          { target: "shift", window: { start: "seated", end: 1 } },
        ],
      }),
      ...(seating.decisive === undefined ? {} : { decisive: seating.decisive }),
    });
  }

  /**
   * Mounts a high or astride seat, including a seat on a moving carrier.
   *
   * Supply the seat at its action-entry position and name the carrier in
   * `seat.carrier` when it owns the seat. Seat bearing follows that carrier
   * from `seatContact`. Floor plants stay on the floor until release.
   * The mount route applies above 1.2 times the body's popliteal height
   * or when the seat is astride. A lower chair uses the descent in {@link sit}.
   * An astride mount can bear first on its near footrest while the other
   * leg crosses, following Geutjens, Clayton and Kuhnke (2008).
   * The mount uses provisional timing and the cut windows of {@link sit}.
   *
   * @param context The performer, seat, optional carrier and seated hold.
   * @returns The fitted seat transfer, ending seated.
   * @throws {AutoMovieMotionHumanRefusal} As {@link sit}, or for a mount
   *   started on a side the seat excludes.
   * @see https://doi.org/10.1016/j.tvjl.2007.03.025
   */
  export function sitCarried(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSit.IParams>,
  ): IAutoMovieMotionHumanPrepared {
    return sit(context);
  }
}

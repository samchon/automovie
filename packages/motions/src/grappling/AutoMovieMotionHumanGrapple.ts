import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanKuzushi,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanPhases } from "../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanTrunk } from "../authoring/AutoMovieMotionHumanTrunk";
import { AutoMovieMotionHumanRefusal } from "../law/AutoMovieMotionHumanRefusal";

/**
 * The grappling templates: holds, off-balancing and the bodies they move.
 * Each returns its prepared motion; its descriptor is its row of
 * `AutoMovieMotionHumanGrappleTable`.
 */
export namespace AutoMovieMotionHumanGrapple {
  /**
   * Have the base broken: tip forward past the toes, hold there, and come back
   * over a stand.
   *
   * The body tips from the ankles (`AutoMovieMotionHumanTrunk.lean`, share
   * `ankles`) by `depth` degrees over 0.5 s, stays broken `hold` seconds and
   * comes back over 0.5 s (provisional: no study of kuzushi timing was located;
   * one inverted-pendulum time of an adult, `1 / sqrt(g / l)` with `l` about
   * 0.9 m, is 0.3 s).
   *
   * Events: `tip`, `broken`, the decisive instant, and `relax`.
   *
   * @param context The occurrence, with the `depth` (degrees, in (0, 30], 15
   *   when absent: past the toes, `atan(0.15 / 0.9)` = 9.5°) and the `hold`
   *   (seconds, 1 when absent).
   * @returns The prepared motion.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` (axis `depth`) for a
   *   depth outside (0, 30] degrees and (axis `hold`) for a negative hold.
   */
  export function kuzushi(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanKuzushi.IParams>,
  ): IAutoMovieMotionHumanPrepared {
    const depth: number = context.params.depth ?? 15;
    AutoMovieMotionHumanRefusal.Bound.within(
      "depth",
      depth,
      0,
      30,
      "degrees",
      "minimum",
    );
    const hold: number = AutoMovieMotionHumanRefusal.Bound.least(
      "hold",
      context.params.hold ?? 1,
      0,
      "s",
    );
    const phases: IAutoMovieMotionHumanPhases<"start" | "tip" | "broken" | "relax" | "end"> =
      AutoMovieMotionHumanPhases.sequence(context, {
        phases: [
          { name: "tip", length: 0.5, fixed: true },
          { name: "broken", length: hold, still: true },
          { name: "relax", length: 0.5, fixed: true },
        ],
      });
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      // A broken base may be cut into anything once it is full, as a throw
      // cuts it.
      interrupts: {
        any: [{ window: { start: "broken", end: 1 }, kind: "inertialize", entry: 0 }],
      },
      phases,
      base: AutoMovieMotionHumanBase.stand(context, { phases }),
      parts: [
        AutoMovieMotionHumanTrunk.lean(context, {
          phases,
          start: "tip",
          end: "end",
          rise: 0.5,
          fall: 0.5,
          toward: { type: "heading", azimuth: 0 },
          angle: depth,
          share: "ankles",
        }),
      ],
      decisive: "broken",
    });
  }
}

import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFasten,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanFrame } from "../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanHand } from "../authoring/AutoMovieMotionHumanHand";
import { AutoMovieMotionHumanPhases } from "../authoring/AutoMovieMotionHumanPhases";

/**
 * Handling action templates: fasteners, grasps, placements and handovers of
 * props. Each prepares its motion once as data; its descriptor is its row in
 * `AutoMovieMotionHumanHandlingTable`.
 */
export namespace AutoMovieMotionHumanHandling {
  /**
   * Work a fastener with one hand's pinch while the other hand steadies the
   * cloth or the casing: draw a zip by its pull, or pass a button through its
   * opening.
   *
   * YKK's usage guidance calls for a straight pull along the zipper chain while
   * the casing is held (https://lyncs.ykkfastening.com/shop/pages/about_products_09.aspx).
   * The hand leaves at `start`, pinches the fastener at `stroke`, works it
   * through by `relax` and is back at `end`; the other hand holds `steady`
   * meanwhile (`AutoMovieMotionHumanHand.fasten`). The approach is timed by
   * Fitts's law over the hand's distance to the fastener's pinched face, a
   * point target, and the return by that distance alone.
   *
   * Cases, each a row of `AutoMovieMotionHumanHandlingTable`:
   *
   * - `zip`: `fastener: { type: "zip", pull, articulation, travel? }`, a
   *   pouch's casing as `steady`;
   * - `button`: `fastener: { type: "button", button, opening }`, the panel's
   *   rim as `steady`.
   *
   * Pass `direction: "open"` to unzip or unbutton.
   *
   * Events: `stroke`, `pinched`, `relax`, `fastened` (decisive) and `end`.
   *
   * @param context The occurrence, with the fastener, the steadying site, the
   *   stroke and the hand bound.
   * @returns The prepared stroke.
   * @throws {AutoMovieMotionHumanRefusal} Each refusal of
   *   `AutoMovieMotionHumanHand.fasten`: `affordance` (axis `fastener.pull`)
   *   for pull faces that are not opposed, (axis `fastener.button`) for a
   *   button that faces away, (axis `fastener.opening`) for an opening
   *   narrower than its button, and `reach` (axis `fastener`) for a fastener
   *   beyond the hand. `parameter` (axis `phases[1].length`) for a negative
   *   `duration` (`AutoMovieMotionHumanPhases.sequence`).
   */
  export function fasten(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanFasten>,
  ): IAutoMovieMotionHumanPrepared {
    const { fastener, direction, steady, duration } = context.params;
    const side: AutoMovieHumanSide = context.params.hand ?? "right";
    const pinched: IAutoMovieMotionFrameTargetSite =
      fastener.type === "zip" ? fastener.pull[0] : fastener.button;
    const reach: number = AutoMovieMotionHumanFrame.distance(context, {
      from: { type: "link", link: `${side}Hand` },
      to: pinched,
      seconds: 0,
    });
    const phases: IAutoMovieMotionHumanPhases<
      "start" | "approach" | "stroke" | "relax" | "end"
    > = AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        {
          name: "approach",
          length: { type: "aimed", reach, target: 0 },
          event: false,
        },
        { name: "stroke", length: duration },
        { name: "relax", length: { type: "transport", reach } },
      ],
    });
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base: AutoMovieMotionHumanBase.entered(context, { phases }),
      parts: [
        AutoMovieMotionHumanHand.fasten(context, {
          phases,
          side,
          fastener,
          ...(direction !== undefined ? { direction } : {}),
          ...(steady !== undefined ? { steady } : {}),
          from: "start",
          at: "stroke",
          until: "relax",
          to: "end",
        }),
      ],
      decisive: "fastened",
    });
  }
}

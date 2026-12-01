import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanZip,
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
   * Brace a fixed pouch with one index and draw its zipper's pull through a
   * straight stroke with the other hand's pinch.
   *
   * YKK's usage guidance calls for a straight pull along the zipper chain while
   * the casing is held (https://lyncs.ykkfastening.com/shop/pages/about_products_09.aspx).
   * The working hand leaves at `start`, pinches the pull at `stroke` (thumb on
   * `thumb`, index on `index`), draws the slider along `slider` to `travel`
   * (its full travel when absent) by `relax`, and is back at `end`; the other
   * index braces `brace` meanwhile (`AutoMovieMotionHumanHand.fasten`). The
   * approach is timed by Fitts's law over the hand's distance to the pull and
   * the pull's width, the return by that distance alone.
   *
   * Cases: close a zipper with `direction: "close"` (the default), open it with
   * `direction: "open"`, stop part way with `travel`.
   *
   * Events: `stroke`, `pinched`, `relax`, `fastened` (decisive) and `end`.
   *
   * @param context The occurrence, with the pouch, its sites, the stroke and
   *   the hand bound.
   * @returns The prepared stroke.
   * @throws {AutoMovieMotionHumanRefusal} Each refusal of
   *   `AutoMovieMotionHumanHand.fasten`: `affordance` (axis `fastener.pull`)
   *   when `thumb` and `index` are not opposed faces, `reach` (axis `fastener`)
   *   for a pouch beyond the hand. `parameter` (axis `phases[1].length`) for a
   *   negative `duration` (`AutoMovieMotionHumanPhases.sequence`).
   */
  export function zip(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanZip>,
  ): IAutoMovieMotionHumanPrepared {
    const { pouch, thumb, index, brace, slider, direction, travel, duration } =
      context.params;
    const side: AutoMovieHumanSide = context.params.hand ?? "right";
    const pull: IAutoMovieMotionFrameTargetSite = {
      type: "site",
      entity: pouch,
      site: thumb,
    };
    const opposed: IAutoMovieMotionFrameTargetSite = {
      type: "site",
      entity: pouch,
      site: index,
    };
    const reach: number = AutoMovieMotionHumanFrame.distance(context, {
      from: { type: "link", link: `${side}Hand` },
      to: pull,
      seconds: 0,
    });
    const phases: IAutoMovieMotionHumanPhases<
      "start" | "approach" | "stroke" | "relax" | "end"
    > = AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        {
          name: "approach",
          length: {
            type: "aimed",
            reach,
            target: AutoMovieMotionHumanFrame.distance(context, {
              from: pull,
              to: opposed,
              seconds: 0,
            }),
          },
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
          fastener: {
            type: "zip",
            pull: [pull, opposed],
            articulation: slider,
            ...(travel !== undefined ? { travel } : {}),
          },
          ...(direction !== undefined ? { direction } : {}),
          steady: { type: "site", entity: pouch, site: brace },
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

import type {
  IAutoMovieCompilerFinding,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import type { IGoalContext } from "../human-goals/IGoalContext";
import { motionFailure } from "../motion/motionFailure";

/**
 * State a swipe as the path that the index pad follows: straight along the width
 * of the screen, on the glass from its first to its last instant.
 */
export function traceSwipe(
  context: Pick<IGoalContext, "props">,
  row: Pick<Reader.IAction, "action">,
  props: Extract<IHumanAction.Part, { type: "traceSwipe" }>["props"],
): IAutoMovieResult<Extract<IHumanAction.Part, { type: "traceAlong" }>["props"], IAutoMovieCompilerFinding, null> {
  const { at, travel, side, screen, from, to } = props;
  const width: number | undefined = context.props.participants?.get(screen.entity)?.affordances
    ?.find(({ id }) => id === screen.site)?.width;
  if (width === undefined) return motionFailure("motion.swipe", "affordance", screen.site, "a screen of a measured width",
    "The shares of a swipe have nothing to be taken of.", [row.action, "screen"]);
  for (const [field, share] of [["from", from], ["to", to]] as const) if (Math.abs(share) > 0.5)
    return motionFailure("motion.swipe", "range", share, "a share between -0.5 and 0.5 of the width from the centre",
      "The pad would leave the screen.", [row.action, field]);
  return { success: true, value: {
    effector: { type: "hand", side, surface: "indexPad" },
    path: { type: "polyline", points: [{ x: from * width, y: 0, z: 0 }, { x: to * width, y: 0, z: 0 }] },
    frame: screen, start: travel?.[0] ?? "start", end: travel?.[1] ?? "end", touch: at,
  } };
}

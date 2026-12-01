import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
} from "@automovie/interface";

import { AutoMovieMotionHumanDefaults } from "../AutoMovieMotionHumanDefaults";
import type { IHumanFrameSolves } from "./IHumanFrameSolves";
import { solveHumanBehindHeadTurn } from "./solveHumanBehindHeadTurn";
import { solveHumanCarryAbduction } from "./solveHumanCarryAbduction";

/*
 * The solves a frame target's places need, each solved once: every place
 * the target names, through its offsets, mirrors and turns, that is a
 * carrying arm or a palm behind the head, for its side. A place without a
 * side is left to the read that refuses it.
 */
export function solveHumanFramePlaces(
  context: IAutoMovieMotionHumanActionContext,
  target: IAutoMovieMotionFrameTarget,
): IHumanFrameSolves {
  switch (target.type) {
    case "offset":
      return solveHumanFramePlaces(context, target.of);
    case "mirror":
    case "turn": {
      const parts: readonly IHumanFrameSolves[] = (
        target.type === "mirror"
          ? [target.of, target.plane]
          : [target.of, target.from, target.to]
      ).map(
        (part: IAutoMovieMotionFrameTarget): IHumanFrameSolves =>
          solveHumanFramePlaces(context, part),
      );
      return {
        carry: Object.assign(
          {},
          ...parts.map(
            (p: IHumanFrameSolves): IHumanFrameSolves["carry"] => p.carry,
          ),
        ),
        behindHead: Object.assign(
          {},
          ...parts.map(
            (p: IHumanFrameSolves): IHumanFrameSolves["behindHead"] =>
              p.behindHead,
          ),
        ),
      };
    }
    case "place":
      if (target.side === undefined) break;
      if (target.name === "carry" && (target.limb ?? "arm") === "arm")
        return {
          carry: {
            [target.side]: solveHumanCarryAbduction(
              context.body,
              target.side,
              AutoMovieMotionHumanDefaults.value(context, {
                key: "carry.elbow",
              }).value as number,
            ),
          },
          behindHead: {},
        };
      if (target.name === "behindHead")
        return {
          carry: {},
          behindHead: {
            [target.side]: solveHumanBehindHeadTurn(context.body, target.side),
          },
        };
      break;
    default:
      break;
  }
  return { carry: {}, behindHead: {} };
}

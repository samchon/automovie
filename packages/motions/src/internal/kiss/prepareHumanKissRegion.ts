import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanKiss,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanTrunk } from "../../authoring/AutoMovieMotionHumanTrunk";
import { HUMAN_KISS_HOLD } from "./HUMAN_KISS_HOLD";
import { HUMAN_KISS_MOUTH } from "./HUMAN_KISS_MOUTH";
import { HUMAN_KISS_TURN } from "./HUMAN_KISS_TURN";
import { HUMAN_KISS_TURNED } from "./HUMAN_KISS_TURNED";
import type { HumanKissInstant } from "./HumanKissInstant";
import { kissRegionRefusal } from "./kissRegionRefusal";
import { isHumanMotionAbort } from "../human-refusal-diagnostics/humanMotionAbort";
import { toHumanMotionError } from "../human-refusal-diagnostics/toHumanMotionError";
import { prepareHumanKissHand } from "./prepareHumanKissHand";

/**
 * The kiss's act.
 *
 * @param context The partner, the region, the role, the side and the hold.
 * @returns The act.
 * @throws {Error} As the head command leaves the region out of reach, refused on `region`, or
 * a hand kiss role names a region other than the back of a hand.
 */
export function prepareHumanKissRegion(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanKiss.IParams>,
): ReturnType<typeof prepareHumanKissHand> {
  const p: IAutoMovieMotionHumanKiss.IParams = context.params;
  const hold: number = p.hold ?? HUMAN_KISS_HOLD;
  const turn: number = HUMAN_KISS_TURNED.includes(p.region)
    ? p.side === "left"
      ? HUMAN_KISS_TURN
      : -HUMAN_KISS_TURN
    : 0;
  if (p.handRole !== undefined) return prepareHumanKissHand(context, hold, turn);
  const target: IAutoMovieMotionFrameTarget = {
    type: "site",
    entity: p.partner,
    site: p.region,
  };
  const mouth: IAutoMovieVector3 = AutoMovieMotionHumanFrame.prepareAt(context, {
    target: HUMAN_KISS_MOUTH,
  })(0).position;
  const region: IAutoMovieVector3 = AutoMovieMotionHumanFrame.prepareAt(context, {
    target,
  })(0).position;
  const travel: number = AutoMovieEngineVector3.distance(mouth, region);
  // What the lean, the spine and the neck leave short, the legs close: the
  // knees sink toward a region below the standing mouth and the heels rise
  // toward one above it.
  const recourse: readonly ("rise" | "lower")[] =
    region.y < mouth.y ? ["lower"] : ["rise"];
  const phases: IAutoMovieMotionHumanPhases<HumanKissInstant> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        {
          name: "approach",
          length: { type: "transport", reach: travel },
          event: false,
        },
        { name: "contact", length: hold, still: true },
        { name: "part", length: { type: "transport", reach: travel } },
      ],
      names: { contact: "ready", part: "relax" },
      ...(p.manner === undefined ? {} : { manner: p.manner }),
    });
  const goal: IAutoMovieMotionHumanEffectorGoal = {
    effector: { type: "head", point: "mouth" },
    target,
    align: "contact",
  };
  let head: IAutoMovieMotionHumanPreparedPart;
  try {
    head = AutoMovieMotionHumanTrunk.head(context, {
      phases,
      goal,
      start: "start",
      time: "contact",
      holdEnd: "part",
      end: "end",
      lean: true,
      recourse,
      ...(turn === 0 ? {} : { turn }),
    });
  } catch (error) {
    if (!isHumanMotionAbort(error) || error.structural) throw error;
    return { success: false, value: null, errors: [kissRegionRefusal(toHumanMotionError(error, context.offset), p.region)] };
  }
  return { success: true, value: {
    phases,
    base: AutoMovieMotionHumanBase.entered(context, { phases }),
    decisive: "contact",
    parts: [head],
  } };
}

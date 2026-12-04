import type {
  AutoMovieMotionHumanChannel,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanReach,
} from "@automovie/interface";

import { planHumanAction } from "../../internal/action-preparation/planHumanAction";
import { prepareHumanPlan } from "../../internal/action-preparation/prepareHumanPlan";
import { prepareHumanMaterialGlove } from "../../authoring/internal/prepareHumanMaterialGlove";
import { prepareHumanMaterialSock } from "../../authoring/internal/prepareHumanMaterialSock";
import { prepareHumanMaterialThread } from "../../authoring/internal/prepareHumanMaterialThread";
import { prepareHumanMaterialTrouser } from "../apparel/prepareHumanMaterialTrouser";
import { prepareHumanReachClosedCollar } from "../apparel/overhead/prepareHumanReachClosedCollar";
import { prepareHumanReachFootwear } from "../../authoring/internal/prepareHumanReachFootwear";
import { prepareHumanReachRemoveClosedCollar } from "../prepared-tracks/prepareHumanReachRemoveClosedCollar";
import { prepareHumanThreadSleeve as prepareSleeve } from "../apparel/hands/prepareHumanThreadSleeve";
import { refuseHumanThreadTimes as threadTimes } from "../apparel/overhead/refuseHumanThreadTimes";

/** Fit the staged wearable pass on the commanded clock. */
export function prepareHumanReachThread<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanReach.IThread<Instant>,
): IAutoMovieMotionHumanPreparedPart {
  const opening: number = props.phases.time(props.times.opening);
  const clear: number = props.phases.time(props.times.clear);
  const end: number = props.phases.end;
  if (opening <= 0 || clear <= opening || clear > end) throw threadTimes(opening);
  if (props.material !== undefined) {
    const ready: number = props.phases.time(props.material.ready);
    if (ready <= 0 || ready >= opening) throw threadTimes(ready);
    if (props.material.glove !== undefined)
      return prepareHumanMaterialGlove(context, props, props.material, {
        ready, opening, clear, end,
      });
    if (props.material.sock !== undefined)
      return prepareHumanMaterialSock(context, props, props.material, {
        ready, opening, clear, end,
      });
    if (props.material.trouser !== undefined) {
      const crossing: number = props.phases.time(
        props.material.trouser.crossing,
      );
      if (crossing <= opening || crossing >= clear) throw threadTimes(crossing);
      return prepareHumanMaterialTrouser(context, props, props.material, {
        ready,
        opening,
        crossing,
        clear,
        end,
      });
    }
    return prepareHumanMaterialThread(context, props, props.material, {
      ready,
      opening,
      clear,
      end,
    });
  }
  if (props.limb === "head")
    return props.direction === "off"
      ? prepareHumanReachRemoveClosedCollar(context, props, { opening, clear, end })
      : prepareHumanReachClosedCollar(context, props, { opening, clear, end });
  const plan: IAutoMovieMotionHumanActionPlan =
    props.limb === "leftLeg" || props.limb === "rightLeg"
      ? prepareHumanReachFootwear(context, props, { opening, clear, end })
      : prepareSleeve(context, props).plan({ opening, clear, end });
  const channels: readonly AutoMovieMotionHumanChannel[] =
    props.limb === "leftLeg" || props.limb === "rightLeg"
      ? ["root", "trunk", "leftLeg", "rightLeg", "leftArm", "rightArm"]
      : props.held === undefined
        ? [props.limb === "leftArm" ? "leftArm" : "rightArm"]
        : ["leftArm", "rightArm"];
  return prepareHumanPlan(planHumanAction(plan, context), {
    name: `thread.${props.limb}`,
    channels,
    start: 0,
    end,
  });
}

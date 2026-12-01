import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanTarget,
  IAutoMovieMotionHumanTouch,
  IAutoMovieMotionHumanTouchEffector,
  IAutoMovieMotionHumanTouchForm,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanTouchEffectorGoal } from "./humanTouchEffectorGoal";
import { humanTouchEffectorPad } from "./humanTouchEffectorPad";
import { humanTouchFormTangent } from "./humanTouchFormTangent";
import { humanTouchLaidLie } from "./humanTouchLaidLie";

/*
 * The arm goal that lays an effector on a region at rest, before any lift or
 * travel: the goal `laid` solves and the wrist a lean is measured to.
 * Parameter body: The body.
 * Parameter posture: The posture the region and the heading are read on.
 * Parameter side: The hand.
 * Parameter effector: The effector.
 * Parameter place: The region.
 * Parameter tangent: Which tangent.
 * Parameter hint: The elbow's hint, world.
 * Parameter along: What the effector's along axis lies on; the tangent when
 * absent.
 * Parameter facing: What the effector faces, when the lay needs it.
 * Parameter elbow: Where the elbow lies, which `arm` lays the effector from;
 * natural when absent.
 * Parameter from: With `reach`, the elbow's place, world.
 * Parameter lean: With `upright`, how far the vessel leans toward the region,
 * degrees (`lie`); upright when absent.
 * Returns: The goal.
 */
export function humanTouchLaidRest(
  body: IAutoMovieMotionHumanBody,
  posture: Pick<IAutoMovieMotionHumanPosture, "root" | "yaw">,
  side: AutoMovieHumanSide,
  effector: IAutoMovieMotionHumanTouchEffector.IEffector,
  place: Pick<IAutoMovieMotionHumanTarget.IPlace, "point" | "normal">,
  tangent: IAutoMovieMotionHumanTouchForm.Tangent,
  hint: IAutoMovieVector3,
  along: IAutoMovieMotionHumanTouch.ITouch["lay"] = "tangent",
  facing?: IAutoMovieVector3,
  elbow?: IAutoMovieMotionHumanTouch.ITouch["elbow"],
  from?: IAutoMovieVector3,
  lean?: number,
): IAutoMovieHumanLimbGoal {
  const normal: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    place.normal,
  );
  const travel: IAutoMovieVector3 = humanTouchFormTangent(
    normal,
    posture.yaw,
    tangent,
    side,
  );
  const at: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    place.point,
    AutoMovieEngineVector3.scale(
      normal,
      humanTouchEffectorPad(body, side, effector),
    ),
  );
  const [faced, lying]: [IAutoMovieVector3, IAutoMovieVector3] = humanTouchLaidLie(
    body,
    posture,
    side,
    along,
    place.point,
    normal,
    travel,
    facing,
    elbow,
    from,
    lean,
  );
  return humanTouchEffectorGoal(
    body,
    side,
    effector,
    at,
    faced,
    lying,
    hint,
    along === "reach",
  );
}

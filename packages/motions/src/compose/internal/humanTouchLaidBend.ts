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

import { AutoMovieMotionHumanBend } from "../../authoring/AutoMovieMotionHumanBend";
import { humanTouchEffectorGoal } from "./humanTouchEffectorGoal";
import { humanTouchFormTangent } from "./humanTouchFormTangent";
import { humanTouchLaidLie } from "./humanTouchLaidLie";

/*
 * An effector laid on a region at rest, before any stroke moves it: the arm
 * goal that lays it, what its two directions lie on by the touch's lay, the
 * elbow's hint for that goal, the arm solved there as the reference every
 * second of a stroke is held to, and the elbow settled with a hand that meets
 * its place end on. The touch stroke (`AutoMovieMotionHumanTouch`) and every
 * law that plans one read these once, on the entry posture.
 */

/*
 * The elbow hint of a touch, solved once on the entry posture for the
 * effector laid on the region there.
 * Parameter body: The body.
 * Parameter posture: The entry posture.
 * Parameter side: The hand.
 * Parameter effector: The effector.
 * Parameter place: The region at the entry.
 * Parameter tangent: Which tangent.
 * Parameter along: What the effector's along axis lies on; the tangent when
 * absent.
 * Parameter facing: What the effector faces, when the lay needs it.
 * Parameter elbow: Where the elbow lies: the place of least strain, or `level`
 * with the shoulder; least strain when absent.
 * Parameter lean: With `upright`, how far the vessel leans toward the region,
 * degrees (`lie`); upright when absent.
 * Returns: The hint, world.
 */
export function humanTouchLaidBend(
  body: IAutoMovieMotionHumanBody,
  posture: IAutoMovieMotionHumanPosture,
  side: AutoMovieHumanSide,
  effector: IAutoMovieMotionHumanTouchEffector.IEffector,
  place: Pick<IAutoMovieMotionHumanTarget.IPlace, "point" | "normal">,
  tangent: IAutoMovieMotionHumanTouchForm.Tangent,
  along: IAutoMovieMotionHumanTouch.ITouch["lay"] = "tangent",
  facing?: IAutoMovieVector3,
  elbow: "natural" | "level" = "natural",
  lean?: number,
): IAutoMovieVector3 {
  const normal: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    place.normal,
  );
  const travel: IAutoMovieVector3 = humanTouchFormTangent(
    normal,
    posture.yaw,
    tangent,
    side,
  );
  const g: IAutoMovieHumanLimbGoal = humanTouchEffectorGoal(
    body,
    side,
    effector,
    place.point,
    ...humanTouchLaidLie(
      body,
      posture,
      side,
      along,
      place.point,
      normal,
      travel,
      facing,
      elbow,
      undefined,
      lean,
    ),
    AutoMovieMotionHumanBend.hang(body, posture, side),
    along === "reach",
  );
  return (
    elbow === "level"
      ? AutoMovieMotionHumanBend.level
      : AutoMovieMotionHumanBend.solve
  )({
    body,
    posture,
    side,
    point: g.point,
    rotation: g.rotation!,
    fallback: "hang",
  });
}

import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanProp,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareOffset as humanHandPrepareOffset } from "../hand-placement/human-hand/prepareOffset";
import { humanRegripSite } from "./humanRegripSite";

/**
 * Where a roll across the fingers leaves the prop, in the grip frame: carried
 * from the forefinger's pad to the little finger's, turned about the palm's
 * normal by that distance over the rolled site's radius (rolling without
 * slipping).
 */
export function humanRegripRolled(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
  prop: IAutoMovieMotionHumanProp,
  id: string,
  start: IAutoMovieRigidTransform,
): IAutoMovieRigidTransform {
  const affordance: IAutoMovieAffordance = humanRegripSite(prop, id);
  if (affordance.radius === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "move.site",
      value: id,
      reason: `${prop.subject}'s ${id} has no radius to roll on`,
      fix: "roll the prop on a round site that states its radius",
    });
  const from: IAutoMovieVector3 = humanHandPrepareOffset(
    context.body,
    side,
    "indexPad",
    "relaxed",
  )().point;
  const to: IAutoMovieVector3 = humanHandPrepareOffset(
    context.body,
    side,
    "littlePad",
    "relaxed",
  )().point;
  const across: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(to, from);
  const { palmLeft, palmRight } = context.body.surfaces.sockets;
  const palm: IAutoMovieVector3 = (side === "left" ? palmLeft : palmRight)
    .normal;
  const roll: IAutoMovieQuaternion = AutoMovieEngineQuaternion.prepareAxisAngle(
    palm,
  )(
    (AutoMovieEngineVector3.length(across) / affordance.radius) *
      (180 / Math.PI),
  );
  return {
    position: AutoMovieEngineVector3.add(start.position, across),
    rotation: AutoMovieEngineQuaternion.multiply(roll, start.rotation),
  };
}

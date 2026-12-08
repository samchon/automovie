import {
  AutoMovieEngineMotionFrame,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanSlot,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanPostureHeading } from "../body-kinematics/humanPostureHeading";
import {
  humanPostureHeadingAngles,
} from "../body-kinematics/humanPostureHeadingAngles";
import { prepareHumanFrameScope } from "../reference-frames/prepareHumanFrameScope";
import { point as seatedPoint } from "../seated-placement/seated/point";
import { prepareRoot as seatedPrepareRoot } from "../seated-placement/seated/prepareRoot";

/** Read the root frame for the authored posture at an occupied site. */
export function prepareHumanSlotFrame(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanSlot.IFrame,
): IAutoMovieRigidTransform {
  const target: IAutoMovieMotionFrameTarget.IEntity = {
    type: "site",
    entity: props.entity,
    site: props.site,
  };
  const site: IAutoMovieRigidTransform =
    AutoMovieEngineMotionFrame.prepareTransform(
      prepareHumanFrameScope(context)(),
      target,
    )(target)(context.offset);
  if (props.posture === "seat") {
    const heading: Pick<
      IAutoMovieMotionHumanPosture,
      "yaw" | "pitch" | "roll"
    > = humanPostureHeadingAngles(site.rotation);
    const socket: IAutoMovieVector3 = seatedPoint(context.body, {
      at: site.position,
      yaw: heading.yaw,
      pitch: heading.pitch,
      roll: heading.roll,
    });
    return {
      position: seatedPrepareRoot(context.body)(socket, heading),
      rotation: humanPostureHeading(heading),
    };
  }
  // The site's +Y, flattened: the side the hand arrives from.
  const out: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    site.rotation,
    { x: 0, y: 1, z: 0 },
  );
  const flat: IAutoMovieVector3 = { x: out.x, y: 0, z: out.z };
  const length: number = AutoMovieEngineVector3.length(flat);
  // A site facing straight up or down has no side: approach along world +Z.
  const away: IAutoMovieVector3 =
    length === 0
      ? { x: 0, y: 0, z: 1 }
      : AutoMovieEngineVector3.scale(flat, 1 / length);
  const reach: number =
    context.body.measure.forearm + context.body.measure.hand;
  const floor: number =
    Math.min(
      context.entry.feet.left.ankle.y,
      context.entry.feet.right.ankle.y,
    ) - context.body.measure.ankleHeight;
  const lowered: number =
    props.posture === "kneel" ? context.body.measure.shank : 0;
  // The body faces the site: its +Z points back along `away`.
  const yaw: number = (Math.atan2(-away.x, -away.z) * 180) / Math.PI;
  return {
    position: {
      x: site.position.x + away.x * reach,
      y: floor + context.body.measure.hipHeight - lowered,
      z: site.position.z + away.z * reach,
    },
    rotation: humanPostureHeading({ yaw, pitch: 0, roll: 0 }),
  };
}

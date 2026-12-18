import { AutoMovieCoreQuaternion, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionContactFreedom,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanGrip,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareCloseHumanGrip } from "../grasp-target/prepareCloseHumanGrip";
import { HUMAN_GRIP_CANDIDATES_CONTACT } from "../grasp/HUMAN_GRIP_CANDIDATES_CONTACT";
import type { IHumanGripOnHeld } from "../grasp/IHumanGripOnHeld";
import { prepareHumanGripBinding } from "../grasp/prepareHumanGripBinding";
import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";
import { propOf } from "./propOf";

/** Prepare a displayed grip reader with its material and closure findings. */
export function prepareGripAt(
  context: IAutoMovieMotionHumanActionContext,
  props: Pick<IAutoMovieMotionHumanGrip.IAt, "target" | "side" | "grip">,
): IAutoMovieResult<(
  t: number,
) => IAutoMovieResult<IAutoMovieMotionHumanGrip.IHeld, IAutoMovieMotionError, null>, IAutoMovieMotionError, null> {
  const subject: ReturnType<typeof propOf> = propOf(
    props.target,
    context.offset,
  );
  if (!subject.success) return subject;
  const wrist: number = context.body.measure.forearm;
  const held: ReturnType<typeof prepareHumanGripBinding> = prepareHumanGripBinding(
    context,
    context.body,
    {
      subject: subject.value,
      affordance: props.target.site,
      side: props.side,
      ...(props.grip === undefined ? {} : { kind: props.grip }),
      bend: { x: 0, y: 0, z: 0 },
    },
    context.offset,
  );
  if (!held.success) return held;
  // A rigid placement moves the hand and every collider together. Close in
  // prop coordinates once, then carry the wrist through each displayed frame.
  const { frame, place } = held.value;
  const read: IHumanGripOnHeld = place({
    position: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  });
  const closure: IAutoMovieMotionHumanGrip.ICloseResult =
    prepareCloseHumanGrip(context.body, props.side, props.grip ?? read.target.grip)(
      { point: read.goal.point, rotation: read.goal.rotation! },
      read.target.colliders,
    );
  const inside: [string, number] | undefined = Object.entries(closure.gaps).find(
    ([, gap]: [string, number]): boolean => gap < -HUMAN_GRIP_CANDIDATES_CONTACT,
  );
  const free: IAutoMovieMotionContactFreedom | undefined = read.goal.freedom;
  const line: IAutoMovieMotionHumanGrip.ILine | undefined =
    (free?.type === "cylinder" || free?.type === "hook") && read.goal.contact !== undefined
      ? { point: read.goal.contact, axis: free.axis }
      : undefined;
  function value(
    t: number,
  ): IAutoMovieResult<IAutoMovieMotionHumanGrip.IHeld, IAutoMovieMotionError, null> {
    const sampled: ReturnType<typeof frame> = frame(context.offset + t);
    if (!sampled.success) return sampled;
    const point: IAutoMovieVector3 = AutoMovieCoreVector3.add(
      sampled.value.position,
      AutoMovieCoreQuaternion.rotateVector(
        sampled.value.rotation,
        read.goal.point,
      ),
    );
    if (inside !== undefined)
      return refuseHumanMotion({
        kind: "reach",
        axis: "affordance",
        value: props.target.site,
        feasible: null,
        reason: `the ${inside[0]} would close ${(-inside[1] * 1000).toFixed(1)} mm inside the part${
          closure.inside?.[inside[0] as IAutoMovieMotionHumanGrip.Digit] === undefined
            ? ""
            : ` "${closure.inside[inside[0] as IAutoMovieMotionHumanGrip.Digit]}"`}`,
        fix: "choose another grip kind or affordance",
      }, context.offset + t, point);
    const goal: IAutoMovieHumanLimbGoal = {
      ...read.goal,
      point,
      rotation: AutoMovieCoreQuaternion.multiply(
        sampled.value.rotation,
        read.goal.rotation!,
      ),
      bend: { ...point, y: point.y - wrist },
    };
    const prepared: IAutoMovieMotionHumanGrip.IHeld = {
      goal,
      closure,
      aperture: read.aperture,
      ...(line === undefined ? {} : { line }),
    };
    return { ...sampled, value: prepared };
  }
  return { ...held, value };
}

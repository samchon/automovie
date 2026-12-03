import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineKinematics,
  AutoMovieEngineMotionProfile,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanBaseSwung,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanPlan } from "../../compose/prepared/prepareHumanPlan";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import { StrikingBody } from "../../striking/internal/StrikingBody";
import { AutoMovieMotionHumanFrame } from "../AutoMovieMotionHumanFrame";
import { prepareHumanBeneath } from "./prepareHumanBeneath";

interface IPreparedSwing {
  measure: IAutoMovieMotionHumanBaseSwung;
  profile: AutoMovieEngineMotionProfile.IPendulumPlan;
  pivot: IAutoMovieVector3;
  axis: IAutoMovieVector3;
  opening: number;
  supports: readonly IAutoMovieMotionHumanEntryState.ISupport[];
}

/** Measure a rigid body's pendulum about a fixed line through its entry grips. */
export function measureBaseHangingSwing(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanBase.IMeasureSwing,
): IAutoMovieMotionHumanBase.ISwingMeasure {
  try {
    return prepareSwing(context, props, 0).measure;
  } catch (error) {
    if (!(error instanceof AutoMovieMotionHumanRefusal)) throw error;
    const { kind, axis, value, feasible, reason, fix } = error;
    return { success: false, kind, axis, value, feasible, reason, fix };
  }
}

/** Sample the exact elliptic pendulum on the authored window. */
export function prepareBaseHangingSwing<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanBase.ISwing<Instant>,
): IAutoMovieMotionHumanPreparedPart {
  const { phases } = props;
  const start: number = phases.time(props.start);
  const end: number = phases.time(props.end);
  if (!(0 <= start && start < end && end === phases.end && end < Infinity))
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter", axis: "end", value: end,
      reason: "the pendulum's crossings need a finite action ending at the swing boundary",
      fix: "end the action at the last swing second",
    });
  if ((props.keys?.length ?? 0) !== 0)
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance", axis: "keys", value: props.keys,
      reason: "the elliptic clock uses the displayed shape's constant inertia",
      fix: "keep the displayed shape throughout this swing",
    });
  const { profile, pivot, axis, opening, supports } = prepareSwing(context, props, end);
  const amplitude: number = profile.at(0).value;
  if (Math.abs(Math.abs(opening) - amplitude) > AutoMovieEngineFilmTolerance.REFINEMENT_ANGLE)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter", axis: "amplitude", value: props.amplitude,
      reason: "the displayed body must begin at the requested turning angle",
      fix: "enter hanging at that turning point",
    });
  const pose: IAutoMovieMotionHumanPosture = prepareHumanBeneath(context)(0);
  const rotation = AutoMovieEngineQuaternion.prepareAxisAngle(axis);
  const sign: number = Math.sign(opening);
  const terminal: IAutoMovieMotionHumanPosture = turned(end);
  const events: IAutoMovieMotionEvent[] = [];
  for (let i: number = 0; ; i++) {
    const time: number = start + (i / 2 + 0.25) * profile.period;
    if (time > end) break;
    events.push({ name: `bottom${i + 1}`, time });
  }
  if (props.release === true) events.push({ name: "release", time: end });
  return prepareHumanPlan({
    end,
    events,
    contacts: supports.map((support) => ({ ...support, start: 0, end: 1 })),
    hands: ["left", "right"],
    base: { kind: props.release === true ? "airborne" : "hanging" },
    posture: (t): IAutoMovieMotionHumanPosture =>
      t <= start ? pose : t >= end ? terminal : turned(t),
  });

  function turned(t: number): IAutoMovieMotionHumanPosture {
    return {
      ...pose,
      rotation: {
        about: pivot,
        turn: rotation(sign * (profile.at(t - start).value - amplitude)),
      },
    };
  }
}

function prepareSwing(
  context: IAutoMovieMotionHumanActionContext,
  { holds, amplitude }: IAutoMovieMotionHumanBase.IMeasureSwing,
  end: number,
): IPreparedSwing {
  const { body, entry } = context;
  if (entry.base.kind !== "hanging" || (context.beneath?.length ?? 0) !== 0)
    throw new AutoMovieMotionHumanRefusal({
      kind: "base", axis: "base", value: entry.base.kind,
      reason: "the pendulum uses a displayed shape already hanging on stationary grips",
      fix: "enter hanging from the specified grips",
    });
  if (amplitude === "giant")
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance", axis: "amplitude", value: amplitude,
      reason: "a giant requires a full-rotation drive through the inverted balance",
      fix: "give a pendulum amplitude below 180 degrees",
    });
  AutoMovieMotionHumanRefusal.Bound.within("amplitude", amplitude, 0, 180, "deg", "both");
  if (holds.length < 1 || holds.length > 2 || entry.supports.length !== holds.length)
    refuseHolds();
  const bones: IAutoMovieResolvedBones = preparePoseBones(body)(entry.pose);
  const supports: IAutoMovieMotionHumanEntryState.ISupport[] = [];
  const frames: IAutoMovieRigidTransform[] = [];
  for (const hold of holds) {
    const { effector, target } = hold;
    if (
      effector.type !== "hand" || target.type !== "site" ||
      target.entity === undefined || target.entity === context.subject ||
      hold.kind === "bear" || hold.step === true
    ) refuseHolds();
    const part: "leftHand" | "rightHand" = `${effector.side}Hand`;
    if (supports.some((contact): boolean => contact.part === part)) refuseHolds();
    const support = entry.supports.find((contact): boolean =>
      contact.part === part && contact.kind === "grip" &&
      contact.support.kind === "prop" && contact.support.subject === target.entity &&
      contact.support.point === target.site,
    );
    if (support === undefined) refuseHolds();
    const reader = context.prop(target.entity);
    const { motion, point, poseAt, mounted, worn, held } = reader.prop;
    if (!(reader.restsThrough?.(context.offset + end) ??
      (motion === undefined && point === undefined && poseAt === undefined &&
        mounted === undefined && worn === undefined && held === undefined)))
      refuseHolds();
    const frame: IAutoMovieRigidTransform =
      AutoMovieMotionHumanFrame.prepareAt(context, { target })(0);
    const palm: IAutoMovieVector3 = StrikingBody.prepareRegion(
      body, effector.side === "left" ? "palmLeft" : "palmRight",
    )(bones).point;
    if (AutoMovieEngineVector3.length(AutoMovieEngineVector3.subtract(palm, frame.position)) >
      AutoMovieEngineFilmTolerance.SITE) refuseHolds();
    supports.push(support);
    frames.push(frame);
  }
  const first: IAutoMovieRigidTransform = frames[0]!;
  const pivot: IAutoMovieVector3 = first.position;
  const line: IAutoMovieVector3 = frames.length === 1
    ? AutoMovieEngineQuaternion.rotateVector(first.rotation, { x: 1, y: 0, z: 0 })
    : AutoMovieEngineVector3.subtract(frames[1]!.position, pivot);
  const length: number = Math.hypot(line.x, line.z);
  if (length <= AutoMovieEngineFilmTolerance.REFINEMENT ||
    Math.abs(line.y) > AutoMovieEngineFilmTolerance.REFINEMENT) refuseHolds();
  const axis: IAutoMovieVector3 = { x: line.x / length, y: 0, z: line.z / length };
  const { parts, centre } =
    AutoMovieEngineKinematics.prepareAutoMovieMassModel(body.massModel).pose(bones);
  const radial: IAutoMovieVector3 = perpendicular(centre);
  const arm: number = AutoMovieEngineVector3.length(radial);
  if (!(arm > 0)) refuseHolds();
  let mass: number = 0;
  let moment: number = 0;
  for (const { centerOfMass, inertia, inertiaRotation, mass: weight } of parts) {
    mass += weight;
    const local: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      AutoMovieEngineQuaternion.inverse(inertiaRotation), axis,
    );
    const offset: IAutoMovieVector3 = perpendicular(centerOfMass);
    moment += inertia.x * local.x ** 2 + inertia.y * local.y ** 2 + inertia.z * local.z ** 2 +
      weight * AutoMovieEngineVector3.dot(offset, offset);
  }
  const profile: AutoMovieEngineMotionProfile.IPendulumPlan = AutoMovieEngineMotionProfile.prepare({
    type: "pendulum", start: 0, release: amplitude, pendulum: { rest: 0, mass, moment, arm },
  });
  const opening: number = Math.atan2(axis.z * radial.x - axis.x * radial.z, -radial.y) /
    AutoMovieEngineQuaternion.DEG2RAD;
  const hips: IAutoMovieVector3 = bones[AutoMovieEngineBoneIndex.hips]!.worldPosition;
  const radius: number = AutoMovieEngineVector3.length(perpendicular(hips));
  return {
    measure: {
      success: true, period: profile.period,
      speed: radius * Math.abs(profile.at(profile.period / 4).rate) * AutoMovieEngineQuaternion.DEG2RAD,
    },
    profile, pivot, axis, opening, supports,
  };

  function perpendicular(point: IAutoMovieVector3): IAutoMovieVector3 {
    const offset: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(point, pivot);
    return AutoMovieEngineVector3.subtract(offset,
      AutoMovieEngineVector3.scale(axis, AutoMovieEngineVector3.dot(axis, offset)));
  }
  function refuseHolds(): never {
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach", axis: "holds", value: holds,
      reason: "the displayed palms do not define the requested stationary horizontal hinge",
      fix: "establish one or two grips on a stationary horizontal bar first",
    });
  }
}

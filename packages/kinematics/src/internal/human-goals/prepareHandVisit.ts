import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryMotionSampling as Sampling,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieRigidTransform as Frame,
  IAutoMovieCompilerFinding,
  IAutoMovieResult,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import { prepareLimbFit } from "../human-action/prepareLimbFit";
import { motionFailure } from "../motion/motionFailure";
import type { IGoalContext } from "./IGoalContext";
import type { IGoalTrack } from "./IGoalTrack";
import type { IHandVisit } from "./IHandVisit";
import { limbFitViolation } from "./limbFitViolation";
import { solveContactSpin } from "./solveContactSpin";

const { share } = Sampling.prepareMinimumJerk();

/**
 * Prepare the way of a hand that leaves where the body has it, works on a line
 * or point it may turn about, and comes back.
 *
 * The way goes from rest to rest in a straight line, towards the place where it
 * is at each instant, so that it stays continuous for a place that moves. The
 * turn that the work leaves free is chosen once, nearest to the preferred one
 * that the arm admits at every instant named by the work.
 *
 * @reference Flash & Hogan, "The coordination of arm movements: an experimentally
 * confirmed mathematical model", Journal of Neuroscience 5(7), 1985, 1688-1703.
 */
export function prepareHandVisit(
  context: IGoalContext,
  row: Reader.IAction,
  visit: IHandVisit,
): IAutoMovieResult<IGoalTrack, IAutoMovieCompilerFinding, null> {
  const { performer, action, interval } = row;
  const { side, start, arrival, release, back, material, touch, preferred, decisive, place } = visit;
  if (
    !(start <= arrival &&
    arrival <= release &&
    (back === undefined ||
    release <= back))
  )
    return motionFailure("motion.reach", "timing", action,
      "instants in the order of setting out, arriving, letting go and coming back",
      "The hand works before it is there or returns before it lets go.", [action, side]);
  const rig = context.rigs.get(performer);
  const fit = rig?.human && rig.skeleton
    ? prepareLimbFit(rig, `${side}Arm`)
    : null;
  const end: number = Math.min(back ?? interval.end, interval.end);
  /** An instant within the action, whose later instants a cut takes away. */
  const within = (
    second: number,
    from: Reader.IInstant["side"],
  ): Reader.IInstant =>
    second < interval.end
      ? { filmSecond: second, side: from }
      : { filmSecond: interval.end, side: "left" };
  const wristOf = (actor: Reader.ISubject | undefined): Frame | undefined => {
    const bone = actor?.bones?.[Index[`${side}Hand`]];
    return actor && bone && Rigid.prepareCompose(actor.root)(Rigid.bone(bone));
  };
  const bendOf = (actor: Reader.ISubject): Vector | undefined => {
    const bone = actor.bones?.[Index[`${side}LowerArm`]];
    return bone && Rigid.preparePoint(actor.root)(bone.worldPosition);
  };
  const from: Frame | undefined = wristOf(
    context.base(performer, { filmSecond: start }),
  );
  const rest: Frame | undefined = back === undefined
    ? from
    : wristOf(context.base(performer, within(back, "left")));
  if (!from || !rest)
    return motionFailure("motion.reach", "reference", performer, "a posed arm at departure and return",
      "The hand has no place to set out from.", [action, side]);

  const limb = Rigid.prepareParent(material);
  const turn = Q.prepareAxisAngle({ x: 0, y: 1, z: 0 });
  const wristAt = (frame: Frame, degrees: number): Frame =>
    limb({
      position: frame.position,
      rotation: Q.multiply(frame.rotation, turn(degrees)),
    });
  const skeleton = rig?.skeleton;
  const checks: ((degrees: number) => number)[] = [];
  if (fit && skeleton) for (const second of decisive) {
    const instant: Reader.IInstant = within(second, "right");
    const actor = context.base(performer, instant);
    const bend = actor && bendOf(actor);
    if (!actor?.bones || !bend) return motionFailure("motion.reach", "reference", performer, "a posed arm at work",
      "The arm has no pose to choose a turn from.", [action, side]);
    const frame = place(instant, actor);
    if (!frame.success) return frame;
    const { bones, root } = actor;
    const pose = actor.motion?.pose ??
      { skeleton: skeleton.id, root: null, joints: [] };
    checks.push((degrees) => {
      const wrist: Frame = wristAt(frame.value, degrees);
      return limbFitViolation(
        fit(
          root,
          pose,
          bones,
          {
            point: wrist.position,
            rotation: wrist.rotation,
            bend,
            reach: "exact",
            contact: material.position,
          },
          action,
        ),
      );
    });
  }
  const violation = (degrees: number): number => Math.max(
    0,
    ...checks.map((check) => check(degrees)),
  );
  const degrees: number = solveContactSpin(preferred - 180, preferred + 180, preferred, violation) ??
    preferred;

  return { success: true, value: {
    performer, action, limb: `${side}Arm`, start, end,
    freeArm: { arrival, release, base: (instant) => context.base(performer, instant) },
    at(instant, owner) {
      const t: number = instant.filmSecond;
      if (t < start || t > end) return { success: true, value: null };
      const bend = bendOf(owner);
      if (!bend) return motionFailure("motion.reach", "reference", performer, "a posed elbow",
        "The arm has no bend reference.", [action, side]);
      const frame = place(instant, owner);
      if (!frame.success) return frame;
      const there: Frame = wristAt(frame.value, degrees);
      const away: Frame = t < arrival ? from : rest;
      const presence: number = t < arrival ? share((t - start) / (arrival - start))
        : t <= release || back === undefined ? 1 : share((back - t) / (back - release));
      return { success: true, value: {
        point: V.prepareLerp(away.position, there.position)(presence),
        rotation: Q.prepareSlerp(away.rotation, there.rotation)(presence),
        bend, reach: "exact", contact: material.position,
        ...(touch && arrival <= t && t <= release ? { touch: true as const } : {}),
      } };
    },
  } };
}

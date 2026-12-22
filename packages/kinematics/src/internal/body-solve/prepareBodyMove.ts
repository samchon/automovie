import {
  AutoMovieGeometryBodySolveOperations as Solve,
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone as Bone,
  IAutoMovieJointPose,
  IAutoMoviePerformanceReader as Reader,
  IAutoMoviePose,
  IAutoMovieResolvedBones as Bones,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { IRig } from "../performance/retainedRigs";
import { BODY_LIMBS } from "./BODY_LIMBS";
import type { IBodyDemand } from "./IBodyDemand";
import type { prepareBody } from "./prepareBody";

/**
 * Prepare the pose of a reference that a change moves.
 *
 * The change moves the root and every joint, and the limbs are measured where
 * that puts them. Laying a held limb onto its place again by its closed form
 * would undo the solve where it matters: the least change stretches a limb, and
 * a stretched limb has no bend plane to lay it by.
 */
export function prepareBodyMove(rig: IRig, tools: ReturnType<typeof prepareBody>) {
  const { body, changing } = tools;
  const pose: Solve.IArticulatedPose = body.open();
  const resolve = rig.resolve!;
  /** Measure a limb where its joints put it. */
  function observe(goal: Reader.ILimb, root: Frame, joints: ReadonlyMap<Bone, IAutoMovieJointPose>, bones: Bones): Reader.ILimb {
    const { limb, requested } = goal;
    const [, lower, end] = BODY_LIMBS[limb];
    const actual: Frame = Rigid.prepareCompose(root)(Rigid.bone(bones[Index[end]]!));
    const local = Rigid.prepareLocalPoint(requested), at = Rigid.preparePoint(actual);
    const turned: boolean = goal.orientationErrorDegrees !== null;
    return { ...goal, actual, limits: tools.limits(limb, joints),
      twist: turned ? joints.get(lower)?.twist ?? 0 : null,
      requested: turned ? requested : { ...requested, rotation: actual.rotation },
      positionErrorMetres: V.distance(actual.position, requested.position),
      orientationErrorDegrees: turned ? Q.angle(actual.rotation, requested.rotation) / Q.DEG2RAD : null,
      contacts: goal.contacts.map(({ requested, boundMetres }) => {
        const reached: Vector = at(local(requested));
        return { requested, actual: reached, errorMetres: V.distance(requested, reached), boundMetres };
      }) };
  }
  /**
   * Move a reference.
   *
   * @returns The moved subject, and by how much the worst hold is missed, one
   *   where film would show it.
   */
  return function move(subject: Reader.ISubject, demand: IBodyDemand, change: Float64Array, rate: Float64Array):
    { subject: Reader.ISubject; missed: number } {
    const base: IAutoMoviePose = subject.motion!.pose;
    pose.refer(demand.root, demand.joints);
    pose.move(change, 0);
    const moved = new Map(base.joints.map((joint) => [joint.bone, joint]));
    for (const joint of pose.joints()) if (changing.has(joint.bone)) moved.set(joint.bone, joint);
    const world: Frame = pose.root();
    const root: Frame = base.root
      ? Rigid.prepareParent({ position: base.root.translation, rotation: base.root.rotation })(world) : world;
    const shown: IAutoMoviePose = { ...base, joints: [...moved.values()] };
    const bones: Bones = resolve(shown);
    let missed: number = 0;
    for (const { bone, local, target, attitude, exact } of demand.holds) if (exact) {
      missed = Math.max(missed, V.distance(target, pose.point(bone, local)) / Film.FILM_REFINEMENT);
      if (attitude) missed = Math.max(missed,
        Q.angle(attitude, pose.frame(bone).rotation) / (Film.FILM_REFINEMENT_ANGLE * Q.DEG2RAD));
    }
    return { missed, subject: {
      ...subject, root, bones, limbs: subject.limbs.map((goal) => observe(goal, root, moved, bones)),
      motion: { pose: shown, expression: subject.motion!.expression },
      ...rates(subject, root, change, rate),
    } };
  };
  /** The root's velocity and spin once the change adds its own. */
  function rates(subject: Reader.ISubject, root: Frame, change: Float64Array, rate: Float64Array):
    Pick<Reader.ISubject, "velocity" | "angularVelocity"> {
    const { velocity, angularVelocity } = subject;
    if (!angularVelocity) return { velocity: null, angularVelocity };
    const { scales } = body;
    const read = (from: Float64Array, at: number, unit: number): Vector => ({
      x: from[at]! * scales[at]! * unit, y: from[at + 1]! * scales[at + 1]! * unit, z: from[at + 2]! * scales[at + 2]! * unit });
    const turn: Vector = read(change, 3, Q.DEG2RAD), turning: Vector = read(rate, 3, Q.DEG2RAD);
    // The left Jacobian of SO(3): I + (1 - cos t) / t^2 [v] + (t - sin t) / t^3 [v]^2.
    const angle: number = V.length(turn);
    const once: Vector = V.cross(turn, turning), twice: Vector = V.cross(turn, once);
    const half: number = angle === 0 ? 0 : Math.sin(angle / 2) / angle;
    const third: number = angle < 0.01 ? 1 / 6 - angle * angle / 120 : (angle - Math.sin(angle)) / (angle * angle * angle);
    const own: Vector = V.add(turning, V.add(V.scale(once, 2 * half * half), V.scale(twice, third)));
    const spin: Vector = V.add(Q.rotateVector(Q.fromAxisAngleVector(turn), angularVelocity), own);
    if (!velocity) return { velocity, angularVelocity: spin };
    // The pose may stand off the subject's root. Its origin carries the change.
    const base = subject.motion!.pose.root;
    const before: Vector = base ? Q.rotateVector(subject.root.rotation, base.translation) : { x: 0, y: 0, z: 0 };
    const after: Vector = base ? Q.rotateVector(root.rotation, base.translation) : before;
    const origin: Vector = V.add(V.add(velocity, V.cross(angularVelocity, before)), read(rate, 0, 1));
    return { angularVelocity: spin, velocity: V.subtract(origin, V.cross(spin, after)) };
  }
}

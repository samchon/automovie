import {
  AutoMovieGeometryBodySolveOperations as Solve,
  AutoMovieGeometryBoneIndex as Index,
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
import type { prepareBodyFreedoms } from "./prepareBodyFreedoms";
import { turnRate } from "./turnRate";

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
  /**
   * Measure a limb where its joints put it. A limb that travels in joint angles
   * has no place to keep, so it is asked to be where it is.
   *
   * @param chosen The frame that the solve chose for a hold that gives, else null.
   */
  function observe(goal: Reader.ILimb, chosen: Frame | null, travels: boolean, root: Frame,
    joints: ReadonlyMap<Bone, IAutoMovieJointPose>, bones: Bones): Reader.ILimb {
    const { limb } = goal;
    const [, lower, end] = BODY_LIMBS[limb];
    const actual: Frame = Rigid.prepareCompose(root)(Rigid.bone(bones[Index[end]]!));
    if (travels) {
      const local = Rigid.prepareLocalPoint(goal.requested), at = Rigid.preparePoint(actual);
      return { ...goal, actual, requested: actual, limits: tools.limits(limb, joints),
        twist: goal.twist === null ? null : joints.get(lower)?.twist ?? 0,
        positionErrorMetres: 0, orientationErrorDegrees: goal.orientationErrorDegrees === null ? null : 0,
        contacts: goal.contacts.map(({ requested, boundMetres }) => {
          const reached: Vector = at(local(requested));
          return { requested: reached, actual: reached, errorMetres: 0, boundMetres };
        }) };
    }
    const requested: Frame = chosen ?? goal.requested;
    const local = Rigid.prepareLocalPoint(goal.requested), at = Rigid.preparePoint(actual);
    const asked = Rigid.preparePoint(requested);
    const turned: boolean = goal.orientationErrorDegrees !== null;
    return { ...goal, actual, limits: tools.limits(limb, joints),
      twist: turned ? joints.get(lower)?.twist ?? 0 : null,
      requested: turned ? requested : { ...requested, rotation: actual.rotation },
      positionErrorMetres: V.distance(actual.position, requested.position),
      orientationErrorDegrees: turned ? Q.angle(actual.rotation, requested.rotation) / Q.DEG2RAD : null,
      contacts: goal.contacts.map((contact) => {
        const point: Vector = local(contact.requested), reached: Vector = at(point);
        const wanted: Vector = chosen ? asked(point) : contact.requested;
        return { requested: wanted, actual: reached, errorMetres: V.distance(wanted, reached), boundMetres: contact.boundMetres };
      }) };
  }
  return function move(subject: Reader.ISubject, demand: IBodyDemand, freedoms: ReturnType<typeof prepareBodyFreedoms>,
    change: Float64Array, rate: Float64Array): Reader.ISubject {
    /** The frame that a limb with a free hold was given. */
    const chosen = new Map(demand.holds.flatMap(({ limb, target, attitude, terms: { free } }) =>
      limb && attitude && free.length
        ? [[limb, freedoms.place({ position: target, rotation: attitude }, free).frame] as const] : []));
    const base: IAutoMoviePose = subject.motion!.pose;
    pose.refer(demand.root, demand.joints);
    pose.move(change, 0);
    const moved = new Map(demand.joints.map((joint) => [joint.bone, joint]));
    for (const joint of pose.joints()) if (changing.has(joint.bone)) moved.set(joint.bone, joint);
    const world: Frame = pose.root();
    const root: Frame = base.root
      ? Rigid.prepareParent({ position: base.root.translation, rotation: base.root.rotation })(world) : world;
    const shown: IAutoMoviePose = { ...base, joints: [...moved.values()] };
    const bones: Bones = resolve(shown);
    return {
      ...subject, root, bones,
      limbs: subject.limbs.map((goal) => observe(goal, chosen.get(goal.limb) ?? null, demand.loose.has(goal.limb), root, moved, bones)),
      motion: { pose: shown, expression: subject.motion!.expression },
      ...rates(subject, root, change, rate),
    };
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
    const spin: Vector = V.add(Q.rotateVector(Q.fromAxisAngleVector(turn), angularVelocity), turnRate(turn, turning));
    if (!velocity) return { velocity, angularVelocity: spin };
    // The pose may stand off the subject's root. Its origin carries the change.
    const base = subject.motion!.pose.root;
    const before: Vector = base ? Q.rotateVector(subject.root.rotation, base.translation) : { x: 0, y: 0, z: 0 };
    const after: Vector = base ? Q.rotateVector(root.rotation, base.translation) : before;
    const origin: Vector = V.add(V.add(velocity, V.cross(angularVelocity, before)), read(rate, 0, 1));
    return { angularVelocity: spin, velocity: V.subtract(origin, V.cross(spin, after)) };
  }
}

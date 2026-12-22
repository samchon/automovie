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
import type { IBodyHold } from "./IBodyHold";
import type { IBodyMover } from "./IBodyMover";
import type { prepareBody } from "./prepareBody";
import { turnRate } from "./turnRate";

/**
 * Prepare the pose of a reference that a change moves.
 *
 * The change moves the root and every joint. Between two keys of its curve a held
 * limb misses its place by a little, which its own joints take back from where
 * the change puts them. That keeps the bend of the limb that the solve chose, also
 * where it is stretched and has no bend plane of its own.
 */
export function prepareBodyMove(rig: IRig, tools: ReturnType<typeof prepareBody>) {
  const { body, changing, place } = tools;
  const pose: Solve.IArticulatedPose = body.open();
  const resolve = rig.resolve!;
  /**
   * Measure a limb where its joints put it. A limb that travels in joint angles
   * has no place to keep, so it is asked to be where it is.
   *
   * @param chosen The frame that the solve took a hold to, null for one that stays.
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
  /** What the pose shown misses of the holds that no limb with a goal answers for. */
  function missed(holds: readonly IBodyHold[], chosen: ReadonlyMap<IBodyHold, Frame>): IBodyMover.IMiss[] {
    return holds.flatMap((hold) => {
      const { bone, local, facing, target, attitude, exact, goal } = hold;
      if (goal || !exact) return [];
      const at: Frame | undefined = chosen.get(hold);
      const metres: number = target ? V.distance(pose.point(bone, local), at?.position ?? target) : 0;
      const degrees: number = attitude
        ? Q.angle(Q.multiply(pose.frame(bone).rotation, facing), at?.rotation ?? attitude) / Q.DEG2RAD : 0;
      return metres > Film.FILM_REFINEMENT || degrees > Film.FILM_REFINEMENT_ANGLE ? [{ bone, metres, degrees }] : [];
    });
  }
  /** @param chosen The frames of the holds that give or are carried. */
  return function move(subject: Reader.ISubject, demand: IBodyDemand, chosen: ReadonlyMap<IBodyHold, Frame>,
    change: Float64Array, rate: Float64Array): IBodyMover.IShown {
    const limbs = new Map(demand.holds.map((hold) => [hold.limb, chosen.get(hold) ?? null]));
    const base: IAutoMoviePose = subject.motion!.pose;
    pose.refer(demand.root, demand.joints);
    pose.move(change, 0);
    const settled: Float64Array = change.slice();
    for (const hold of demand.holds) place(pose, settled, hold, chosen.get(hold)
      ?? { position: hold.target ?? V.create(0, 0, 0), rotation: hold.attitude ?? Q.identity() });
    const moved = new Map(demand.joints.map((joint) => [joint.bone, joint]));
    for (const joint of pose.joints()) if (changing.has(joint.bone)) moved.set(joint.bone, joint);
    const world: Frame = pose.root();
    const root: Frame = base.root
      ? Rigid.prepareParent({ position: base.root.translation, rotation: base.root.rotation })(world) : world;
    const shown: IAutoMoviePose = { ...base, joints: [...moved.values()] };
    const bones: Bones = resolve(shown);
    return { missed: missed(demand.holds, chosen), subject: {
      ...subject, root, bones,
      limbs: subject.limbs.map((goal) => observe(goal, limbs.get(goal.limb) ?? null, demand.loose.has(goal.limb), root, moved, bones)),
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

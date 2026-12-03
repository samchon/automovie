import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanExerciseKey,
  IAutoMovieMotionHumanJoints,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { StrikingBody } from "../../striking/internal/StrikingBody";

/*
 * A keyed whole-body posture of an exercise: the body's tilt, its turn and its
 * joints, with no place of its own. Where the body is follows from what bears
 * it: the key is pinned by naming bones whose mean stays at a point (`pinned`),
 * so the support neither slides nor sinks while the joints move.
 *
 * Angles are clinical degrees. A leg stood on a flat foot under a pitched trunk
 * is written by `stood`, which gives the hip and the ankle the angles that keep
 * the foot level.
 */
export namespace ExerciseKey {
  /*
   * The key of a body's relaxed standing: its arms hanging as the stand law
   * hangs them (`stand.relaxed`). A plan that names it in its spans holds the
   * one record it built, so its spans compare it by identity.
   * Parameter body: The body.
   * Returns: The key.
   */
  export function standing(
    body: IAutoMovieMotionHumanBody,
  ): IAutoMovieMotionHumanExerciseKey.IKey {
    return {
      pitch: 0,
      roll: 0,
      yaw: 0,
      lift: 0,
      joints: body.relaxed,
    };
  }

  /*
   * The key of a displayed pose: every joint as the pose shows it, with no
   * tilt, turn or lift of its own, so a law that leaves the pose starts from
   * the body as it was shown, its stance and its feet, rather than from a
   * relaxed stand the cut would jump to.
   * Parameter pose: The displayed pose, an action's entry.
   * Returns: The key.
   */
  export function shown(
    pose: IAutoMoviePose,
  ): IAutoMovieMotionHumanExerciseKey.IKey {
    const joints: IAutoMovieMotionHumanJoints.Angles = {};
    for (const joint of pose.joints)
      joints[joint.bone] = [
        joint.flexion ?? 0,
        joint.abduction ?? 0,
        joint.twist ?? 0,
      ];
    return { pitch: 0, roll: 0, yaw: 0, lift: 0, joints };
  }

  /*
   * Prepare a key from the whole body's part and the limbs' angles, on a body:
   * an arm's unstated abduction and elbow are the body's relaxed ones
   * (`stand.relaxed`).
   * Parameter body: The body.
   * Returns: The key of a trunk (the tilt, the turn, the lift and the spine),
   * the angles both sides share, and what the left and the right side have
   * instead.
   */
  export function prepareFrom(
    body: IAutoMovieMotionHumanBody,
  ): (
    trunk: IAutoMovieMotionHumanExerciseKey.ITrunk,
    both: IAutoMovieMotionHumanExerciseKey.ILimb,
    left?: IAutoMovieMotionHumanExerciseKey.ILimb,
    right?: IAutoMovieMotionHumanExerciseKey.ILimb,
  ) => IAutoMovieMotionHumanExerciseKey.IKey {
    const rest: IAutoMovieMotionHumanJoints.Angles = standing(body).joints;
    const leftArm: readonly [number, number, number] = rest.leftUpperArm!;
    const leftElbow: readonly [number, number, number] = rest.leftLowerArm!;
    const rightArm: readonly [number, number, number] = rest.rightUpperArm!;
    const rightElbow: readonly [number, number, number] = rest.rightLowerArm!;
    return (
      trunk: IAutoMovieMotionHumanExerciseKey.ITrunk,
      both: IAutoMovieMotionHumanExerciseKey.ILimb,
      left: IAutoMovieMotionHumanExerciseKey.ILimb = {},
      right: IAutoMovieMotionHumanExerciseKey.ILimb = {},
    ): IAutoMovieMotionHumanExerciseKey.IKey => {
      const joints: IAutoMovieMotionHumanJoints.Angles = { ...rest };
      const a: IAutoMovieMotionHumanExerciseKey.ILimb = { ...both, ...left };
      joints.leftUpperLeg = [a.hip ?? 0, a.spread ?? 0, a.turn ?? 0];
      joints.leftLowerLeg = [a.knee ?? 0, 0, 0];
      joints.leftFoot = [a.ankle ?? 0, 0, 0];
      joints.leftToes = [a.toes ?? 0, 0, 0];
      joints.leftUpperArm = [
        a.shoulder ?? 0,
        a.raise ?? leftArm[1],
        a.twist ?? 0,
      ];
      joints.leftLowerArm = [a.elbow ?? leftElbow[0], 0, 0];
      joints.leftHand = [a.wrist ?? 0, 0, 0];
      joints.leftShoulder = [0, a.shrug ?? 0, 0];
      const b: IAutoMovieMotionHumanExerciseKey.ILimb = { ...both, ...right };
      joints.rightUpperLeg = [b.hip ?? 0, b.spread ?? 0, b.turn ?? 0];
      joints.rightLowerLeg = [b.knee ?? 0, 0, 0];
      joints.rightFoot = [b.ankle ?? 0, 0, 0];
      joints.rightToes = [b.toes ?? 0, 0, 0];
      joints.rightUpperArm = [
        b.shoulder ?? 0,
        b.raise ?? rightArm[1],
        b.twist ?? 0,
      ];
      joints.rightLowerArm = [b.elbow ?? rightElbow[0], 0, 0];
      joints.rightHand = [b.wrist ?? 0, 0, 0];
      joints.rightShoulder = [0, b.shrug ?? 0, 0];
      joints.spine = trunk.spine ?? [0, 0, 0];
      joints.chest = trunk.chest ?? [0, 0, 0];
      joints.neck = [trunk.neck ?? 0, 0, 0];
      return {
        pitch: trunk.pitch ?? 0,
        roll: trunk.roll ?? 0,
        yaw: trunk.yaw ?? 0,
        lift: trunk.lift ?? 0,
        joints,
      };
    };
  }

  /*
   * A leg stood on a level foot under a pitched trunk: the shank leans forward
   * by `shank`, the knee bends by `knee`, and the hip takes what is left so the
   * thigh meets the pitched pelvis.
   * Parameter pitch: The whole body's forward tilt, degrees.
   * Parameter knee: Knee flexion, degrees.
   * Parameter shank: The shank's forward lean from the vertical, degrees.
   * Returns: The hip, knee and ankle angles.
   */
  export function stood(
    pitch: number,
    knee: number,
    shank: number,
  ): IAutoMovieMotionHumanExerciseKey.ILimb {
    return { hip: pitch + knee - shank, knee, ankle: shank };
  }

  /*
   * The same key on the other side.
   * Parameter key: The key.
   * Returns: Its mirror image.
   */
  export function mirror(
    key: IAutoMovieMotionHumanExerciseKey.IKey,
  ): IAutoMovieMotionHumanExerciseKey.IKey {
    const joints: IAutoMovieMotionHumanJoints.Angles = {};
    for (const [bone, angles] of Object.entries(key.joints) as [
      AutoMovieHumanoidBone,
      readonly [number, number, number],
    ][])
      if (bone.startsWith("left"))
        joints[`right${bone.slice(4)}` as AutoMovieHumanoidBone] = angles;
      else if (bone.startsWith("right"))
        joints[`left${bone.slice(5)}` as AutoMovieHumanoidBone] = angles;
      else joints[bone] = [angles[0], -angles[1], -angles[2]];
    return { ...key, roll: -key.roll, yaw: -key.yaw, joints };
  }

  /*
   * Prepare the mean place of bones' origins, or of grip sockets, on a posture.
   * Parameter body: The body.
   * Parameter bones: The bones or grip sockets.
   * Returns: The mean in world metres of a posture, from an exact map for this
   * same body and posture from the caller's synchronous evaluation; when the
   * map is absent the full raw trunk read is retained.
   */
  export function prepareMean(
    body: IAutoMovieMotionHumanBody,
    bones: readonly IAutoMovieMotionHumanExerciseKey.Pin[],
  ): (
    posture: IAutoMovieMotionHumanPosture,
    resolved?: IAutoMovieResolvedBones,
  ) => IAutoMovieVector3 {
    const reads: ((resolved: IAutoMovieResolvedBones) => IAutoMovieVector3)[] =
      bones.map(
        (
          bone: IAutoMovieMotionHumanExerciseKey.Pin,
        ): ((resolved: IAutoMovieResolvedBones) => IAutoMovieVector3) =>
          prepareAt(body, bone),
      );
    const each: number = 1 / bones.length;
    const trunk: ReturnType<typeof StrikingBody.prepareTrunk> =
      StrikingBody.prepareTrunk(body);
    return (
      posture: IAutoMovieMotionHumanPosture,
      resolved?: IAutoMovieResolvedBones,
    ): IAutoMovieVector3 => {
      const placed: IAutoMovieResolvedBones = resolved ?? trunk(posture);
      let sum: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
      for (const read of reads)
        sum = AutoMovieEngineVector3.add(sum, read(placed));
      return AutoMovieEngineVector3.scale(sum, each);
    };
  }

  /*
   * Prepare a pin's place on resolved bones: a bone's origin, or a grip
   * socket's point on its hand.
   * Parameter body: The body.
   * Parameter pin: The bone or grip socket.
   * Returns: The place on the resolved bones, world metres; it throws when the
   * rig has no such bone.
   */
  export function prepareAt(
    body: IAutoMovieMotionHumanBody,
    pin: IAutoMovieMotionHumanExerciseKey.Pin,
  ): (resolved: IAutoMovieResolvedBones) => IAutoMovieVector3 {
    if (pin === "gripLeft" || pin === "gripRight") {
      const socket: IAutoMovieMotionHumanBody["surfaces"]["sockets"]["gripLeft"] =
        body.surfaces.sockets[pin];
      const index: number = AutoMovieEngineBoneIndex[socket.bone];
      const point: ReturnType<
        typeof AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePoint
      > =
        AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(
          socket,
        );
      return (resolved: IAutoMovieResolvedBones): IAutoMovieVector3 => {
        const bone: IAutoMovieResolvedBone | undefined = resolved[index];
        if (bone === undefined)
          throw new Error(`The rig has no bone ${socket.bone}`);
        return point(bone);
      };
    }
    const index: number = AutoMovieEngineBoneIndex[pin];
    return (resolved: IAutoMovieResolvedBones): IAutoMovieVector3 => {
      const found: IAutoMovieVector3 | undefined =
        resolved[index]?.worldPosition;
      if (found === undefined) throw new Error(`The rig has no bone ${pin}`);
      return found;
    };
  }

  /*
   * A key as a posture with its root at the origin.
   * Parameter key: The key.
   * Parameter yaw: The heading the exercise is entered on, degrees.
   * Returns: The posture.
   */
  export function posed(
    key: IAutoMovieMotionHumanExerciseKey.IKey,
    yaw: number,
  ): IAutoMovieMotionHumanPosture {
    return {
      root: { x: 0, y: 0, z: 0 },
      yaw: yaw + key.yaw,
      pitch: key.pitch,
      roll: key.roll,
      joints: key.joints,
      limbs: {},
    };
  }

  /*
   * Prepare a key placed by what bears it: the posture whose named bones' mean
   * is at a point, lifted by the key's lift.
   * Parameter body: The body.
   * Parameter yaw: The heading the exercise is entered on, degrees.
   * Parameter pin: The bones, or the grip sockets, that bear.
   * Parameter requested: Optional output demand containing every pin bone, or its
   * socket's bone; omitted, the full raw trunk read is retained.
   * Returns: The posture of a key, where their mean stays at a place in world
   * metres, with an optional genuine same-body ROM projector; every actual
   * direct joint still passes canonical admission.
   */
  export function preparePinned(
    body: IAutoMovieMotionHumanBody,
    yaw: number,
    pin: readonly IAutoMovieMotionHumanExerciseKey.Pin[],
    requested?: readonly AutoMovieHumanoidBone[],
  ): (
    key: IAutoMovieMotionHumanExerciseKey.IKey,
    place: IAutoMovieVector3,
    projection?: IAutoMovieMotionHumanPosture.Projection,
  ) => IAutoMovieMotionHumanPosture {
    const posedAt: ReturnType<typeof preparePinnedHeading> =
      preparePinnedHeading(body, pin, requested);
    return (key, place, projection) => posedAt(key, yaw, place, projection);
  }

  /*
   * Bind the same body and pin geometry when the heading follows the path.
   */
  export function preparePinnedHeading(
    body: IAutoMovieMotionHumanBody,
    pin: readonly IAutoMovieMotionHumanExerciseKey.Pin[],
    requested?: readonly AutoMovieHumanoidBone[],
  ): (
    key: IAutoMovieMotionHumanExerciseKey.IKey,
    yaw: number,
    place: IAutoMovieVector3,
    projection?: IAutoMovieMotionHumanPosture.Projection,
  ) => IAutoMovieMotionHumanPosture {
    const mean: ReturnType<typeof prepareMean> = prepareMean(body, pin);
    const trunk: ReturnType<typeof StrikingBody.prepareTrunk> =
      StrikingBody.prepareTrunk(body, requested);
    return (
      key: IAutoMovieMotionHumanExerciseKey.IKey,
      yaw: number,
      place: IAutoMovieVector3,
      projection?: IAutoMovieMotionHumanPosture.Projection,
    ): IAutoMovieMotionHumanPosture => {
      const free: IAutoMovieMotionHumanPosture = posed(key, yaw);
      const offset: IAutoMovieVector3 = mean(
        free,
        requested === undefined && projection === undefined
          ? undefined
          : trunk(free),
      );
      return {
        ...free,
        root: {
          x: place.x - offset.x,
          y: place.y - offset.y + key.lift * body.measure.stature,
          z: place.z - offset.z,
        },
      };
    };
  }
}

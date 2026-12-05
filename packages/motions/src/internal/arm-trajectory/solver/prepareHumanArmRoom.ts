import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanArmClearance,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
} from "@automovie/interface";
import { prepareHumanArmObstacles } from "../../arm-clearance/HumanArmClearance";
import type { IPrepareHumanArmRoomRead } from "./IPrepareHumanArmRoomRead";
import { prepareHumanArmOvershoot } from "../kinematics/prepareHumanArmOvershoot";
import { prepareHumanColliderPlacement } from "../../collider-placement/prepareHumanColliderPlacement";
import { prepareHumanCollidersPlaced } from "../../collider-placement/prepareHumanCollidersPlaced";
import { preparePoseBones } from "../../body-kinematics/preparePoseBones";
import { readHumanArmObstacleBones } from "../../arm-clearance/obstacles/readHumanArmObstacleBones";
import { prepareArm as autoMovieMotionHumanAuditTanglePrepareArm } from "../../collider-audit/auto-movie-motion-human-audit-tangle/prepareArm";

/**
 * One arm's room (`HumanArmClearance.room`) read for many joint angles of that
 * arm in one pose: a search that turns only the arm (a swing's added abduction)
 * reads the same number for each candidate as `room` does, while the rest of
 * the body is posed and placed once.
 *
 * The pose's bones are read once. Each candidate then writes the arm's three
 * joints over the pose as edits of the engine's fixed-source reader, which
 * recomposes only the bones below the shoulder, and only those bones' profile
 * segments are placed again; every other bone and placed segment is the one
 * read at preparation, which no joint of the arm moves.
 * Parameter body: The body.
 * Parameter side: The arm.
 * Returns: The stage of one pose: the pose, where the trunk, the legs and the
 * other arm are read, once; another body's placed colliders in the arm's way,
 * none when absent; what each of the two readings may keep, degrees, none when
 * absent; the pose's bones and placed segments, where the caller holds them for
 * this very pose's values (`prepareHumanArmSwing`'s second arm, posed as the first
 * left it), read here when absent; and an optional decision boundary, over
 * which a witness suffices and without which the complete numeric maximum is
 * returned. Its reader gives the room of the arm at given joint angles,
 * degrees, as `HumanArmClearance.room` reads it.
 */
export function prepareHumanArmRoom(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): (
  pose: IAutoMoviePose,
  others?: readonly IAutoMovieMotionHumanColliders.IPlaced[],
  baseline?: IAutoMovieMotionHumanArmClearance.IBaseline,
  read?: IPrepareHumanArmRoomRead,
  threshold?: number,
) => (
  arm: IAutoMovieMotionHumanArmClearance.IArm,
  compareBase?: boolean,
) => number {
  const upper: AutoMovieHumanoidBone = `${side}UpperArm`;
  const lower: AutoMovieHumanoidBone = `${side}LowerArm`;
  const hand: AutoMovieHumanoidBone = `${side}Hand`;
  const elbow: number = AutoMovieEngineBoneIndex[lower];
  const wrist: number = AutoMovieEngineBoneIndex[hand];

  // The bones the arm's joints move: the shoulder's subtree.
  function subtree(bone: AutoMovieHumanoidBone): AutoMovieHumanoidBone[] {
    const children = body.topology.children[AutoMovieEngineBoneIndex[bone]];
    return [
      bone,
      ...[...(children ?? [])]
        .reverse()
        .flatMap((child): AutoMovieHumanoidBone[] => subtree(child.bone)),
    ];
  }
  const moved: AutoMovieHumanoidBone[] = subtree(upper);
  const place: ReturnType<typeof prepareHumanCollidersPlaced> =
    prepareHumanCollidersPlaced(body, moved);
  const bonesOf = preparePoseBones(body);
  const placement = prepareHumanColliderPlacement(body);
  const matches = prepareMatchesHumanArmRoom(side);
  const tangle: ReturnType<typeof autoMovieMotionHumanAuditTanglePrepareArm> =
    autoMovieMotionHumanAuditTanglePrepareArm(body, side);
  const other: readonly AutoMovieHumanSide[] = [
    side === "left" ? "right" : "left",
  ];
  const obstacles = prepareHumanArmObstacles(body, other);
  const fixedObstacles: boolean = readHumanArmObstacleBones(other).every(
    (bone: AutoMovieHumanoidBone): boolean => !moved.includes(bone),
  );
  return (
    pose: IAutoMoviePose,
    others: readonly IAutoMovieMotionHumanColliders.IPlaced[] = [],
    baseline: IAutoMovieMotionHumanArmClearance.IBaseline = {
      forearm: 0,
      segments: 0,
    },
    read?: IPrepareHumanArmRoomRead,
    threshold?: number,
  ) => {
    // Which of the arm's three joints the pose carries: only those are written.
    const carriesUpper: boolean = pose.joints.some((j) => j.bone === upper);
    const carriesLower: boolean = pose.joints.some((j) => j.bone === lower);
    const carriesHand: boolean = pose.joints.some((j) => j.bone === hand);
    const matched = matches(pose);

    // The body as the pose puts it, read and placed once.
    const base: IAutoMovieResolvedBones = read?.bones ?? bonesOf(pose);
    const placed: IAutoMovieMotionHumanColliders.IPlaced[] =
      read?.placed ?? placement(base);
    const overshoot = prepareHumanArmOvershoot(body, side, others, false);
    const slots: number[] = placed.flatMap(
      (segment: IAutoMovieMotionHumanColliders.IPlaced, index: number): number[] =>
        moved.includes(segment.bone) ? [index] : [],
    );
    const fixed: ReturnType<
      IAutoMovieMotionHumanBody["poseResolution"]["preparePose"]
    > = body.poseResolution.preparePose(pose, moved);
    // Only poses in the edited subtree change during the search.
    const forearmRoom: ReturnType<typeof overshoot> | undefined =
      fixedObstacles ? overshoot(obstacles(base, placed)) : undefined;

    const exceeded: ((degrees: number) => boolean) | undefined =
      threshold === undefined
        ? undefined
        : (degrees: number): boolean => degrees - baseline.segments > threshold;
    function measure(
      bones: IAutoMovieResolvedBones,
      current: readonly IAutoMovieMotionHumanColliders.IPlaced[],
    ): number {
      const forearm: number =
        (forearmRoom ?? overshoot(obstacles(bones, current)))(
          bones[elbow]!.worldPosition,
          bones[wrist]!.worldPosition,
        ) - baseline.forearm;
      if (threshold !== undefined && forearm > threshold) return forearm;
      const segments: number =
        tangle(bones, current, exceeded) - baseline.segments;
      return Math.max(0, forearm, segments);
    }

    return (
      arm: IAutoMovieMotionHumanArmClearance.IArm,
      compareBase?: boolean,
    ): number => {
      if (compareBase === true && matched(arm)) return measure(base, placed);
      const edits: IAutoMovieJointPose[] = [
        ...(carriesUpper ? [record(upper, arm.upper)] : []),
        ...(carriesLower ? [record(lower, arm.lower)] : []),
        ...(carriesHand ? [record(hand, arm.hand)] : []),
      ];

      // The whole body's bones in their original order, the subtree's replaced.
      const turned: IAutoMovieResolvedBones = fixed.resolveMap(edits);
      const bones: (IAutoMovieResolvedBone | undefined)[] = base.slice();
      turned.forEach(
        (frame: IAutoMovieResolvedBone | undefined, index: number): void => {
          if (frame !== undefined && bones[index] !== undefined)
            bones[index] = frame;
        },
      );

      // The whole body's placed segments in the profile's order, the subtree's replaced.
      const again: IAutoMovieMotionHumanColliders.IPlaced[] = place(bones);
      if (again.length !== slots.length)
        return measure(bones, placement(bones));
      const current: IAutoMovieMotionHumanColliders.IPlaced[] = placed.slice();
      for (let index: number = 0; index < slots.length; ++index)
        current[slots[index]!] = again[index]!;
      return measure(bones, current);
    };
  };
}

/**
 * A joint's record at an arm's angles.
 */
function record(
  bone: AutoMovieHumanoidBone,
  angles: readonly [number, number, number],
): IAutoMovieJointPose {
  return {
    bone,
    flexion: angles[0],
    abduction: angles[1],
    twist: angles[2],
  };
}

/**
 * Whether writing an arm back (`HumanArmClearance.posed`) leaves every record
 * of its three joints with the values it holds.
 */
function prepareMatchesHumanArmRoom(
  side: AutoMovieHumanSide,
): (
  pose: IAutoMoviePose,
) => (arm: IAutoMovieMotionHumanArmClearance.IArm) => boolean {
  const upper: AutoMovieHumanoidBone = `${side}UpperArm`;
  const lower: AutoMovieHumanoidBone = `${side}LowerArm`;
  const hand: AutoMovieHumanoidBone = `${side}Hand`;
  return (pose: IAutoMoviePose) => {
    const uppers: IAutoMovieJointPose[] = pose.joints.filter(
      (joint): boolean => joint.bone === upper,
    );
    const lowers: IAutoMovieJointPose[] = pose.joints.filter(
      (joint): boolean => joint.bone === lower,
    );
    const hands: IAutoMovieJointPose[] = pose.joints.filter(
      (joint): boolean => joint.bone === hand,
    );
    return (arm: IAutoMovieMotionHumanArmClearance.IArm): boolean =>
      uppers.every((joint): boolean => holds(joint, arm.upper)) &&
      lowers.every((joint): boolean => holds(joint, arm.lower)) &&
      hands.every((joint): boolean => holds(joint, arm.hand));
  };
}

/**
 * Whether a record holds an arm's angles.
 */
function holds(
  joint: IAutoMovieJointPose,
  angles: readonly [number, number, number],
): boolean {
  return (
    Object.is(joint.flexion, angles[0]) &&
    Object.is(joint.abduction, angles[1]) &&
    Object.is(joint.twist, angles[2])
  );
}

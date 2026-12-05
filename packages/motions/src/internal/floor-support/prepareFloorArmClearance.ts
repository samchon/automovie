import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
  IAutoMovieMotionHumanArmClearance,
  AutoMovieHumanSide,
} from "@automovie/interface";
import {
  prepareResolveHumanPosture,
} from "../body-kinematics/prepareResolveHumanPosture";
import {
  prepareHumanArmClearanceRoom,
  prepareClearedHumanArm,
  preparePosedHumanArmClearance,
} from "../arm-clearance/HumanArmClearance";
import { ZERO } from "./ZERO";
import { prepareSamples } from "./prepareSamples";
import { reaches } from "./reaches";

/**
 * The posture with each arm kept within its allowed room.
 */
function prepareCleared(
  body: IAutoMovieMotionHumanBody,
): (
  posture: IAutoMovieMotionHumanPosture,
  allowed: Readonly<Rooms>,
) => IAutoMovieMotionHumanPosture {
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body);
  const leftRoom: ReturnType<typeof prepareHumanArmClearanceRoom> =
    prepareHumanArmClearanceRoom(body, "left");
  const rightRoom: ReturnType<typeof prepareHumanArmClearanceRoom> =
    prepareHumanArmClearanceRoom(body, "right");
  const leftCleared: ReturnType<typeof prepareClearedHumanArm> =
    prepareClearedHumanArm(body, "left");
  const rightCleared: ReturnType<typeof prepareClearedHumanArm> =
    prepareClearedHumanArm(body, "right");
  const leftPosed: ReturnType<typeof preparePosedHumanArmClearance> =
    preparePosedHumanArmClearance("left");
  return (
    posture: IAutoMovieMotionHumanPosture,
    allowed: Readonly<Rooms>,
  ): IAutoMovieMotionHumanPosture => {
    const pose: IAutoMoviePose = resolve(posture).pose;
    const leftArm: IAutoMovieMotionHumanArmClearance.IArm = armsOf(pose).left;
    const left: IAutoMovieMotionHumanArmClearance.IArm | undefined =
      leftRoom(pose, leftArm) <= allowed.left
        ? undefined
        : leftCleared(allowed.left)(pose, leftArm);
    // The right arm reads the pose the left one was written into.
    const turned: IAutoMoviePose =
      left === undefined ? pose : leftPosed(pose, left);
    const rightArm: IAutoMovieMotionHumanArmClearance.IArm =
      armsOf(turned).right;
    const right: IAutoMovieMotionHumanArmClearance.IArm | undefined =
      rightRoom(turned, rightArm) <= allowed.right
        ? undefined
        : rightCleared(allowed.right)(turned, rightArm);
    return left === undefined && right === undefined
      ? posture
      : {
          ...posture,
          joints: {
            ...posture.joints,
            ...(left === undefined
              ? {}
              : { leftUpperArm: left.upper, leftLowerArm: left.lower }),
            ...(right === undefined
              ? {}
              : { rightUpperArm: right.upper, rightLowerArm: right.lower }),
          },
        };
  };
}

/**
 * The room each arm of a posture lacks, degrees.
 */
function prepareRooms(
  body: IAutoMovieMotionHumanBody,
): (posture: IAutoMovieMotionHumanPosture) => Rooms {
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body);
  const leftRoom: ReturnType<typeof prepareHumanArmClearanceRoom> =
    prepareHumanArmClearanceRoom(body, "left");
  const rightRoom: ReturnType<typeof prepareHumanArmClearanceRoom> =
    prepareHumanArmClearanceRoom(body, "right");
  return (posture: IAutoMovieMotionHumanPosture): Rooms => {
    const pose: IAutoMoviePose = resolve(posture).pose;
    const { left, right }: IArms = armsOf(pose);
    return {
      left: leftRoom(pose, left),
      right: rightRoom(pose, right),
    };
  };
}

/**
 * Both arms' clinical angles as a resolved pose displays them, in one pass over
 * its joints.
 */
function armsOf(pose: IAutoMoviePose): IArms {
  const arms: IArms = {
    left: { upper: ZERO, lower: ZERO, hand: ZERO },
    right: { upper: ZERO, lower: ZERO, hand: ZERO },
  };
  // A pose lists one joint of each name, so the order of the walk decides
  // nothing; from the last joint back, of two of a name the first would hold.
  for (let place: number = pose.joints.length - 1; place >= 0; --place) {
    const joint: IAutoMoviePose["joints"][number] = pose.joints[place]!;
    const address: ArmJointAddress | undefined = ARM_JOINTS[joint.bone];
    if (address === undefined) continue;
    const [side, part] = address;
    arms[side][part] = [
      joint.flexion ?? 0,
      joint.abduction ?? 0,
      joint.twist ?? 0,
    ];
  }
  return arms;
}

/** A displayed arm joint's address in the two clinical arm frames. */
type ArmJointAddress = readonly [
  AutoMovieHumanSide,
  keyof IAutoMovieMotionHumanArmClearance.IArm,
];

const ARM_JOINTS: Partial<
  Record<IAutoMoviePose["joints"][number]["bone"], ArmJointAddress>
> = {
  leftUpperArm: ["left", "upper"],
  leftLowerArm: ["left", "lower"],
  leftHand: ["left", "hand"],
  rightUpperArm: ["right", "upper"],
  rightLowerArm: ["right", "lower"],
  rightHand: ["right", "hand"],
};

/**
 * Prepare the clearance of one floor law's key-to-key blends.
 *
 * Each blend's two keys and evenly spaced blends between them are read here,
 * as many as `samples` shows keep any dip between two readings within the
 * audit's self-penetration allowance; a blend whose arms stay within their
 * allowance at every one of those is left exactly as blended, so only a blend
 * that carries an arm through the body pays a posture resolve per query.
 * Parameter body: The body.
 * Parameter keys: Each blend's posture at a weight, in the law's key order, the
 * reader the blend is read by.
 * Returns: Each blend's reader at a weight, in the same order, with its arms
 * kept within the keys' blended room.
 */
export function prepareFloorArmClearance(
  body: IAutoMovieMotionHumanBody,
  keys: readonly ((weight: number) => IAutoMovieMotionHumanPosture)[],
): ((weight: number) => IAutoMovieMotionHumanPosture)[] {
  const samples: ReturnType<typeof prepareSamples> = prepareSamples(
    reaches(body),
  );
  const rooms: (posture: IAutoMovieMotionHumanPosture) => Rooms =
    prepareRooms(body);
  const cleared: ReturnType<typeof prepareCleared> = prepareCleared(body);
  return keys.map(
    (
      keyed: (weight: number) => IAutoMovieMotionHumanPosture,
    ): ((weight: number) => IAutoMovieMotionHumanPosture) => {
      const first: IAutoMovieMotionHumanPosture = keyed(0);
      const last: IAutoMovieMotionHumanPosture = keyed(1);
      const from: Rooms = rooms(first);
      const to: Rooms = rooms(last);
      const left: number = to.left - from.left;
      const right: number = to.right - from.right;
      function allowed(weight: number): Rooms {
        return {
          left: from.left + left * weight,
          right: from.right + right * weight,
        };
      }
      const count: number = samples(first, last);
      let flagged: boolean = false;
      for (let i: number = 1; i < count && !flagged; i++) {
        const weight: number = i / count;
        const read: Rooms = rooms(keyed(weight));
        const limit: Rooms = allowed(weight);
        flagged = read.left > limit.left || read.right > limit.right;
      }
      return flagged
        ? (weight: number): IAutoMovieMotionHumanPosture => {
            const posture: IAutoMovieMotionHumanPosture = keyed(weight);
            return weight <= 0 || weight >= 1
              ? posture
              : cleared(posture, allowed(weight));
          }
        : keyed;
    },
  );
}

/**
 * Both arms' angles.
 */
interface IArms {
  left: IAutoMovieMotionHumanArmClearance.IArm;
  right: IAutoMovieMotionHumanArmClearance.IArm;
}

/**
 * Arm rooms by side, degrees.
 */
interface Rooms {
  left: number;
  right: number;
}

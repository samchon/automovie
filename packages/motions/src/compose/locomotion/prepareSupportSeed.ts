import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanBodyFitTypes,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanSupport,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { listResolvedBones } from "../../posture/internal/listResolvedBones";
import { prepareHumanCollidersLowest } from "../../internal/collider-placement/bounds/prepareHumanCollidersLowest";
import { preparePoseBones } from "../../internal/body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../../internal/body-kinematics/prepareResolveHumanPosture";

/*
 * Start a static support solve from its predecessor aligned onto the new keyed
 * contact. Knee and trunk contacts move the root, since those sites have no
 * wrist or ankle chain ending at them. Held hands and feet then counter that
 * movement through their own analytic fits. The resulting pose is a candidate
 * for the original whole-body constraint merit.
 * Parameter body: The same body as the support being fitted.
 * Returns: By the predecessor with its previously solved joint angles, the
 * authored supports, in the order of the targets, and the fit's actual
 * per-contact world placements, the candidate, absent when no knee or trunk
 * contact names a place.
 */
export function prepareSupportSeed(
  body: IAutoMovieMotionHumanBody,
): (
  from: IAutoMovieMotionHumanPosture,
  contacts: readonly IAutoMovieMotionHumanSupport.IContact[],
  targets: readonly IAutoMovieMotionHumanBodyFitTypes.ITarget[],
) => Seed {
  const whole: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body);
  const lowest: ReturnType<typeof prepareHumanCollidersLowest> =
    prepareHumanCollidersLowest(body);
  return (from, contacts, targets) => {
    const effectors: IEffector[] = [];
    for (let i: number = 0; i < contacts.length; ++i) {
      const { part } = contacts[i]!;
      const target: Target = targets[i]!;
      if (target.on !== undefined || target.axes?.length === 0) continue;
      effectors.push(effectorOf(part, target));
    }
    if (
      !effectors.some(
        ({ limb }: IEffector): boolean => limb === undefined,
      )
    )
      return undefined;

    const knees: readonly IEffector[] = effectors.filter(
      ({ limb, target }: IEffector): boolean =>
        limb === undefined && target.bone.endsWith("LowerLeg"),
    );
    const knee: IEffector | undefined =
      knees.length === 1 ? knees[0] : undefined;
    const near: ILimb = knee?.target.bone.startsWith("left")
      ? LEFT_LEG
      : RIGHT_LEG;
    const names: readonly AutoMovieHumanoidBone[] = [
      ...effectors.flatMap(
        ({ target, limb }: IEffector): AutoMovieHumanoidBone[] => [
          target.bone,
          ...(limb === undefined ? [] : [limb.end, limb.middle, limb.start]),
        ],
      ),
      ...(knee === undefined ? [] : [near.start, near.end]),
    ];
    const bones: IAutoMovieResolvedBones = preparePoseBones(
      body,
      names,
    )(prepareResolveHumanPosture(body, names)(from).pose);
    const moved: readonly IMoved[] = effectors.map(
      (effector: IEffector): IMoved => ({
        effector,
        correction: corrected(lowest, bones, effector),
      }),
    );
    let x: number = 0;
    let y: number = 0;
    let z: number = 0;
    let countX: number = 0;
    let countY: number = 0;
    let countZ: number = 0;
    for (const { effector, correction } of moved) {
      if (effector.limb !== undefined) continue;
      if (effector.x) {
        x += correction.x;
        ++countX;
      }
      if (effector.y) {
        y += correction.y;
        ++countY;
      }
      if (effector.z) {
        z += correction.z;
        ++countZ;
      }
    }
    const translation: IAutoMovieVector3 = {
      x: countX === 0 ? 0 : x / countX,
      y: countY === 0 ? 0 : y / countY,
      z: countZ === 0 ? 0 : z / countZ,
    };
    const placed: IMoved | undefined =
      knee === undefined
        ? undefined
        : moved.find(({ effector }: IMoved): boolean => effector === knee);
    const nextKnee: SeedPoint =
      placed === undefined
        ? undefined
        : AutoMovieEngineVector3.add(
            bones[placed.effector.index]!.worldPosition,
            placed.correction,
          );
    const move: IAutoMovieVector3 =
      nextKnee === undefined
        ? translation
        : (kneePlacement(bones, near, nextKnee, moved) ?? translation);
    const held: IAutoMovieMotionHumanPosture["limbs"] = moved.reduce(
      (
        limbs: IAutoMovieMotionHumanPosture["limbs"],
        { effector: { limb }, correction }: IMoved,
      ): IAutoMovieMotionHumanPosture["limbs"] => {
        if (limb === undefined) return limbs;
        const end: IAutoMovieResolvedBone = bones[limb.endAt]!;
        return limb.written(limbs, {
          point: AutoMovieEngineVector3.add(end.worldPosition, correction),
          rotation: end.worldRotation,
          bend: AutoMovieEngineVector3.add(
            bones[limb.middleAt]!.worldPosition,
            move,
          ),
          planted: true,
        });
      },
      {},
    );
    const limbs: IAutoMovieMotionHumanPosture["limbs"] =
      nextKnee === undefined || near.goal(held) !== undefined
        ? held
        : near.written(held, {
            point: AutoMovieEngineVector3.add(
              nextKnee,
              AutoMovieEngineVector3.subtract(
                bones[near.endAt]!.worldPosition,
                bones[near.middleAt]!.worldPosition,
              ),
            ),
            bend: nextKnee,
            rotation: bones[near.endAt]!.worldRotation,
            planted: true,
          });
    const shifted: IAutoMovieMotionHumanPosture = {
      ...from,
      root: AutoMovieEngineVector3.add(from.root, move),
      limbs,
    };
    const fitted: IAutoMoviePose = whole(shifted).pose;
    const joints: IAutoMovieMotionHumanPosture["joints"] = {};
    for (const joint of fitted.joints)
      joints[joint.bone] = [
        joint.flexion ?? 0,
        joint.abduction ?? 0,
        joint.twist ?? 0,
      ];
    return { ...shifted, joints, limbs: {} };
  };
}

type Target = IAutoMovieMotionHumanBodyFitTypes.ITarget;

/*
 * A limb a contact rides at its end, its bones with their indices and its goal
 * in a posture's limbs.
 */
interface ILimb {
  /*
   * Its wrist or ankle.
   */
  end: AutoMovieHumanoidBone;
  endAt: number;

  /*
   * Its elbow or knee.
   */
  middle: AutoMovieHumanoidBone;
  middleAt: number;

  /*
   * Its shoulder or hip.
   */
  start: AutoMovieHumanoidBone;
  startAt: number;
  goal: (limbs: Limbs) => IAutoMovieHumanLimbGoal | undefined;
  written: (limbs: Limbs, goal: IAutoMovieHumanLimbGoal) => Limbs;
}

type Limbs = IAutoMovieMotionHumanPosture["limbs"];

const LEFT_ARM: ILimb = {
  end: "leftHand",
  endAt: AutoMovieEngineBoneIndex.leftHand,
  middle: "leftLowerArm",
  middleAt: AutoMovieEngineBoneIndex.leftLowerArm,
  start: "leftUpperArm",
  startAt: AutoMovieEngineBoneIndex.leftUpperArm,
  goal: (limbs) => limbs.leftArm,
  written: (limbs, goal) => ({ ...limbs, leftArm: goal }),
};

const RIGHT_ARM: ILimb = {
  end: "rightHand",
  endAt: AutoMovieEngineBoneIndex.rightHand,
  middle: "rightLowerArm",
  middleAt: AutoMovieEngineBoneIndex.rightLowerArm,
  start: "rightUpperArm",
  startAt: AutoMovieEngineBoneIndex.rightUpperArm,
  goal: (limbs) => limbs.rightArm,
  written: (limbs, goal) => ({ ...limbs, rightArm: goal }),
};

const LEFT_LEG: ILimb = {
  end: "leftFoot",
  endAt: AutoMovieEngineBoneIndex.leftFoot,
  middle: "leftLowerLeg",
  middleAt: AutoMovieEngineBoneIndex.leftLowerLeg,
  start: "leftUpperLeg",
  startAt: AutoMovieEngineBoneIndex.leftUpperLeg,
  goal: (limbs) => limbs.leftLeg,
  written: (limbs, goal) => ({ ...limbs, leftLeg: goal }),
};

const RIGHT_LEG: ILimb = {
  end: "rightFoot",
  endAt: AutoMovieEngineBoneIndex.rightFoot,
  middle: "rightLowerLeg",
  middleAt: AutoMovieEngineBoneIndex.rightLowerLeg,
  start: "rightUpperLeg",
  startAt: AutoMovieEngineBoneIndex.rightUpperLeg,
  goal: (limbs) => limbs.rightLeg,
  written: (limbs, goal) => ({ ...limbs, rightLeg: goal }),
};

/*
 * An articulated contact that the body fit must bring to its target.
 */
interface IEffector {
  /*
   * The side's arm or leg, if the contact rides its endpoint.
   */
  limb: ILimb | undefined;

  /*
   * The point for the static fit, in its declared goal frame.
   */
  target: Target;

  /*
   * The target bone's index.
   */
  index: number;

  /*
   * The world coordinates the target constrains.
   */
  x: boolean;
  y: boolean;
  z: boolean;

  /*
   * A floor-bearing foot supplies its own sole height when y is implicit.
   */
  floor: boolean;
}

/*
 * A contact's effector; a target without axes constrains all world coordinates.
 */
function effectorOf(
  part: IAutoMovieMotionHumanSupport.Part,
  target: Target,
): IEffector {
  const limb: ILimb | undefined =
    part === "leftHand"
      ? LEFT_ARM
      : part === "rightHand"
        ? RIGHT_ARM
        : part === "leftFoot"
          ? LEFT_LEG
          : part === "rightFoot"
            ? RIGHT_LEG
            : undefined;
  function holds(axis: "x" | "y" | "z"): boolean {
    return (
      target.axes === undefined ||
      target.axes.some((one: "x" | "y" | "z"): boolean => one === axis)
    );
  }
  const y: boolean = holds("y");
  return {
    limb,
    target,
    index: AutoMovieEngineBoneIndex[target.bone],
    x: holds("x"),
    y,
    z: holds("z"),
    floor:
      (limb === LEFT_LEG || limb === RIGHT_LEG) && target.goal.y === 0 && !y,
  };
}

/*
 * An effector and how far it lies from its target, world metres.
 */
interface IMoved {
  effector: IEffector;
  correction: IAutoMovieVector3;
}

/*
 * How far an effector lies from its target on posed bones.
 */
function corrected(
  lowest: ReturnType<typeof prepareHumanCollidersLowest>,
  bones: IAutoMovieResolvedBones,
  { target, index, limb, floor, x, y, z }: IEffector,
): IAutoMovieVector3 {
  const frame: IAutoMovieResolvedBone = bones[index]!;
  const current: IAutoMovieVector3 =
    target.point === undefined
      ? frame.worldPosition
      : AutoMovieEngineVector3.add(
          frame.worldPosition,
          AutoMovieEngineQuaternion.rotateVector(
            frame.worldRotation,
            target.point,
          ),
        );
  return {
    x: x ? target.goal.x - current.x : 0,
    y: floor
      ? -lowest(listResolvedBones([frame, bones[limb!.endAt]!]))
      : y
        ? target.goal.y - current.y
        : 0,
    z: z ? target.goal.z - current.z : 0,
  };
}

/*
 * An optional additional starting pose for a severely displaced support.
 */
type Seed = IAutoMovieMotionHumanPosture | undefined;

/*
 * A directional upper bound on the hip placement sphere.
 */
interface ICap {
  normal: IAutoMovieVector3;
  limit: number;
}

/*
 * A geometrically available root displacement.
 */
type SeedPoint = IAutoMovieVector3 | undefined;

/*
 * Floating-point guard on the unit-vector dot products.
 */
const SPHERE_ROUNDOFF: number = 8 * Number.EPSILON;

/*
 * A direction every cap admits, and how near it lies to the original.
 */
interface IBest {
  point: SeedPoint;
  score: number;
}

/*
 * A placed knee leaves its hip a sphere of thigh radius. Holding each other
 * endpoint within its chain's length cuts the sphere by a plane:
 *
 * |knee + hipOffset + radius \* direction - end|² ≤ chainLength².
 *
 * The nearest direction is the original, one plane circle, or the intersection
 * of two such circles.
 */
function kneePlacement(
  bones: IAutoMovieResolvedBones,
  near: ILimb,
  knee: IAutoMovieVector3,
  moved: readonly IMoved[],
): SeedPoint {
  const hip: IAutoMovieVector3 = bones[near.startAt]!.worldPosition;
  const radius: number = AutoMovieEngineVector3.distance(
    hip,
    bones[near.middleAt]!.worldPosition,
  );
  if (radius <= 0) return undefined;
  const toward: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    AutoMovieEngineVector3.subtract(hip, knee),
  );
  const caps: ICap[] = [];
  for (const { effector, correction } of moved) {
    const { limb } = effector;
    if (limb === undefined || limb === near) continue;
    const from: IAutoMovieVector3 = bones[limb.startAt]!.worldPosition;
    const mid: IAutoMovieVector3 = bones[limb.middleAt]!.worldPosition;
    const end: IAutoMovieVector3 = bones[limb.endAt]!.worldPosition;
    const fixed: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      end,
      correction,
    );
    const delta: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      AutoMovieEngineVector3.add(
        knee,
        AutoMovieEngineVector3.subtract(from, hip),
      ),
      fixed,
    );
    const distance: number = AutoMovieEngineVector3.length(delta);
    const reach: number =
      AutoMovieEngineVector3.distance(from, mid) +
      AutoMovieEngineVector3.distance(mid, end);
    if (distance + radius <= reach) continue;
    if (distance === 0 || Math.abs(distance - radius) > reach) return undefined;
    caps.push({
      normal: AutoMovieEngineVector3.scale(delta, 1 / distance),
      limit:
        (reach * reach - distance * distance - radius * radius) /
        (2 * distance * radius),
    });
  }
  function better(best: IBest, point: IAutoMovieVector3): IBest {
    const score: number = AutoMovieEngineVector3.dot(point, toward);
    return score > best.score &&
      caps.every(
        (cap: ICap): boolean =>
          AutoMovieEngineVector3.dot(cap.normal, point) <=
          cap.limit + SPHERE_ROUNDOFF,
      )
      ? { point, score }
      : best;
  }
  const original: IBest = better(
    { point: undefined, score: -Infinity },
    toward,
  );
  const best: SeedPoint =
    original.point !== undefined
      ? original.point
      : directions(toward, caps).reduce(better, original).point;
  return best === undefined
    ? undefined
    : AutoMovieEngineVector3.subtract(
        AutoMovieEngineVector3.addScaled(knee, best, radius),
        hip,
      );
}

/*
 * The directions nearest the original on one cap's circle, and where two caps'
 * circles meet.
 */
function directions(
  toward: IAutoMovieVector3,
  caps: readonly ICap[],
): IAutoMovieVector3[] {
  const out: IAutoMovieVector3[] = [];
  for (const [i, a] of caps.entries()) {
    const pole: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(
      toward,
      a.normal,
      -AutoMovieEngineVector3.dot(toward, a.normal),
    );
    if (AutoMovieEngineVector3.length(pole) > SPHERE_ROUNDOFF)
      out.push(
        AutoMovieEngineVector3.addScaled(
          AutoMovieEngineVector3.scale(a.normal, a.limit),
          AutoMovieEngineVector3.normalize(pole),
          Math.sqrt(Math.max(0, 1 - a.limit * a.limit)),
        ),
      );
    for (let j: number = i + 1; j < caps.length; ++j) {
      const b: ICap = caps[j]!;
      const dot: number = AutoMovieEngineVector3.dot(a.normal, b.normal);
      const determinant: number = 1 - dot * dot;
      if (determinant <= SPHERE_ROUNDOFF) continue;
      const line: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        AutoMovieEngineVector3.scale(
          a.normal,
          (a.limit - dot * b.limit) / determinant,
        ),
        AutoMovieEngineVector3.scale(
          b.normal,
          (b.limit - dot * a.limit) / determinant,
        ),
      );
      const lengthSq: number = AutoMovieEngineVector3.dot(line, line);
      if (lengthSq > 1 + SPHERE_ROUNDOFF) continue;
      const across: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
        AutoMovieEngineVector3.cross(a.normal, b.normal),
      );
      const acrossRadius: number = Math.sqrt(Math.max(0, 1 - lengthSq));
      out.push(
        AutoMovieEngineVector3.addScaled(line, across, acrossRadius),
        AutoMovieEngineVector3.addScaled(line, across, -acrossRadius),
      );
    }
  }
  return out;
}

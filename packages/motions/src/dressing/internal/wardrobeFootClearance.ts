import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineMath,
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanArmClearance,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieSwivelSeed,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanArmAnglesAngles } from "../../compose/internal/prepareHumanArmAnglesAngles";
import { prepareHumanGraspRoll } from "../../handling/internal/prepareHumanGraspRoll";
import { preparePickUpPostureShoulder } from "../../handling/internal/preparePickUpPostureShoulder";
import { HumanArmClearance } from "../../posture/internal/HumanArmClearance";
import { HumanArmMirror } from "../../posture/internal/HumanArmMirror";
import { prepareHumanArmTrajectoryContactCircle } from "../../posture/internal/HumanArmTrajectoryContactCircle";
import { prepareHumanArmTrajectoryContext } from "../../posture/internal/HumanArmTrajectoryContext";
import type { HumanArmTrajectory } from "../../posture/internal/HumanArmTrajectory";
import { prepareDecodeHumanArm } from "../../posture/internal/prepareDecodeHumanArm";
import { prepareEncodeHumanArm } from "../../posture/internal/prepareEncodeHumanArm";
import { prepareHumanColliderPlacementPlace } from "../../posture/internal/prepareHumanColliderPlacementPlace";
import { mirrorHumanArmTrajectory } from "../../posture/internal/mirrorHumanArmTrajectory";
import { preparePlaceHumanArm } from "../../posture/internal/preparePlaceHumanArm";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import { prepareReadHumanLimbSeed } from "../../posture/internal/prepareReadHumanLimbSeed";
import { prepareResolveHumanPosture } from "../../posture/internal/prepareResolveHumanPosture";

/** Choose an actual cylinder hold on the fixed body's native elbow circle. */
export function prepareWardrobeFootHeldArm(
  body: IAutoMovieMotionHumanBody,
  hand: AutoMovieHumanSide,
): (
  pose: IAutoMoviePose,
  goal: IAutoMovieHumanLimbGoal,
  previous?: IAutoMovieMotionHumanArmClearance.IArm,
) => IWardrobeFootHeldArm | undefined {
  const left: boolean = hand === "left";
  const angles = prepareHumanArmAnglesAngles(hand);
  const context = prepareHumanArmTrajectoryContext(body, ["right"]);
  const readSeed = prepareReadHumanLimbSeed(body, `${hand}Arm`);
  const arm: readonly AutoMovieHumanoidBone[] = [
    `${hand}UpperArm`,
    `${hand}LowerArm`,
    `${hand}Hand`,
  ];
  return (pose, goal, previous) => {
    if (
      goal.contact === undefined ||
      goal.rotation === undefined ||
      goal.freedom === undefined
    )
      return undefined;
    const base = { pose, others: [] };
    const rest = angles(pose);
    const site = {
      point: AutoMovieEngineVector3.add(
        goal.point,
        AutoMovieEngineQuaternion.rotateVector(goal.rotation, goal.contact),
      ),
      contact: goal.contact,
      rotation: goal.rotation,
      freedom: goal.freedom,
      disc: 0,
    };
    const problem: HumanArmTrajectory.IProblem = {
      body,
      times: [0, 1, 2],
      bases: [base, base, base],
      arms: [{ side: hand, rest, sites: [undefined, site, undefined] }],
      ratio: () => 1,
    };
    const c = context({
      ...(left ? mirrorHumanArmTrajectory(problem) : problem),
      still: true,
    });
    const setup = c.setups[0]!;
    const initial = c.rest[0]!;
    const reference = previous === undefined
      ? initial
      : prepareEncodeHumanArm(setup)(previous);
    const circle = prepareHumanArmTrajectoryContactCircle(c, 0, 1);
    const nearby = circle(reference);
    const rivals = nearby.length === 0 && reference !== initial
      ? circle(initial)
      : nearby;
    let chosen: number[] | undefined;
    let closest: number = Infinity;
    for (const rival of rivals) {
      const cost: number = rival.reduce(
        (sum, value, index) => sum + (value - reference[index]!) ** 2,
        0,
      );
      if (cost < closest) {
        chosen = rival;
        closest = cost;
      }
    }
    if (chosen === undefined) return undefined;
    const held = prepareDecodeHumanArm(setup)(chosen);
    const placed = preparePlaceHumanArm(setup, false)(c.frames[0]![1]!)(chosen);
    const solved: IAutoMoviePose = {
      ...pose,
      joints: [
        ...pose.joints.filter(({ bone }) => !arm.includes(bone)),
        ...[held.upper, held.lower, held.hand].map(
          ([flexion, abduction, twist], index) => ({
            bone: arm[index]!, flexion, abduction, twist,
          }),
        ),
      ],
    };
    const seed = readSeed(solved);
    if (seed === null) return undefined;
    return {
      pose: solved,
      angles: held,
      seed,
      wrist: {
        point: left ? HumanArmMirror.flip(placed.wrist) : placed.wrist,
        rotation: left ? HumanArmMirror.turn(placed.hand) : placed.hand,
      },
      elbow: left ? HumanArmMirror.flip(placed.elbow) : placed.elbow,
    };
  };
}

interface IWardrobeFootHeldArm {
  pose: IAutoMoviePose;
  angles: IAutoMovieMotionHumanArmClearance.IArm;
  seed: IAutoMovieSwivelSeed;
  wrist: IAutoMovieMotionHumanHand.IWrist;
  elbow: IAutoMovieVector3;
}

/** Bind the physical pairs used to choose a free transport's elbow guide. */
export function prepareWardrobeFootArmRoom(
  body: IAutoMovieMotionHumanBody,
  hand: AutoMovieHumanSide,
): (bones: IAutoMovieResolvedBones) => number {
  const { segments } = body.colliders;
  const { related } = body.tangle;
  const indexed = segments.map(({ bone }, index) => ({ bone, index }));
  const active = indexed.filter(
    ({ bone }) =>
      bone === `${hand}UpperArm` ||
      bone === `${hand}LowerArm` ||
      bone === `${hand}Hand` ||
      (bone.startsWith(hand) && HumanArmClearance.DIGITS.test(bone)),
  );
  const obstacles = indexed.filter(({ bone }) =>
    /^(hips|spine|chest|upperChest|neck|head|(left|right)(UpperLeg|LowerLeg|Foot))$/.test(
      bone,
    ),
  );
  const used = [...active, ...obstacles].map(({ index }) => index);
  const place = prepareHumanColliderPlacementPlace(
    used.map((index) => segments[index]!),
    (_segment, index) => used[index]!,
  );
  const pairs = active.flatMap(({ index: arm }) =>
    obstacles.flatMap(({ index: other }) =>
      related[arm]?.[other] === true
        ? []
        : [{
            arm,
            other,
            distance: segments[arm]!.shapes.flatMap((first) =>
              segments[other]!.shapes.map((second) =>
                AutoMovieEnginePhysics.preparePhysicalShapePairDistance(first, second),
              ),
            ),
          }],
    ),
  );
  return (bones) => {
    const frames = new Map(place(bones).map(({ prepared, pose }) => [prepared, pose]));
    let room: number = Infinity;
    for (const pair of pairs) {
      const arm = frames.get(pair.arm);
      const other = frames.get(pair.other);
      if (arm === undefined || other === undefined) continue;
      for (const distance of pair.distance)
        room = Math.min(room, distance(arm, other));
    }
    return room;
  };
}

/** Turn a held cylindrical pull toward the clear side of the seated shank. */
export function prepareWardrobeFootPullRoll(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  pull: IAutoMovieAffordance,
): (
  shoe: IAutoMovieRigidTransform,
  support: IAutoMovieMotionHumanPosture,
  wrist: IAutoMovieMotionHumanHand.IWrist,
) => IAutoMovieMotionHumanHand.IWrist {
  const shank: AutoMovieHumanoidBone = `${side}LowerLeg`;
  const resolve = prepareResolveHumanPosture(body, [shank, `${side}Foot`]);
  const read = preparePoseBones(body, [shank]);
  const shapeBounds = prepareHumanColliderPlacementPlace(
    body.colliders.segments.filter(({ bone }) => bone === shank),
    ({ shapes }) => shapes.map(AutoMovieEnginePhysics.preparePhysicalShapeBounds),
  );
  const pullAlong = AutoMovieEngineQuaternion.rotateVector(pull.frame.rotation, {
    x: 1,
    y: 0,
    z: 0,
  });
  return (shoe, support, wrist) => {
    const pivot = AutoMovieEngineRigidTransform.preparePoint(shoe)(
      pull.frame.translation,
    );
    const axis = AutoMovieEngineQuaternion.rotateVector(shoe.rotation, pullAlong);
    const back = AutoMovieEngineQuaternion.rotateVector(shoe.rotation, {
      x: 0,
      y: 0,
      z: -1,
    });
    const across = AutoMovieEngineVector3.addScaled(
      back,
      axis,
      -AutoMovieEngineVector3.dot(back, axis),
    );
    if (AutoMovieEngineVector3.length(across) <= 1e-9) return wrist;
    const rear = AutoMovieEngineVector3.normalize(across);
    const upright = AutoMovieEngineVector3.cross(axis, rear);
    const up = upright.y >= 0 ? upright : AutoMovieEngineVector3.scale(upright, -1);
    const offset = AutoMovieEngineVector3.subtract(wrist.point, pivot);
    const old = AutoMovieEngineVector3.dot(offset, rear);
    const high = AutoMovieEngineVector3.dot(offset, up);
    const radius = Math.hypot(old, high);
    if (radius === 0) return wrist;

    // The wrist circle and the rear support plane are in the same pull frame.
    // Retain the higher of the circle's two crossings so the arm can reach.
    const relative = AutoMovieEngineRigidTransform.prepareRelative({
      position: pivot,
      rotation: AutoMovieEngineMath.rotationBetween({ x: 1, y: 0, z: 0 }, rear),
    });
    let clearance = old;
    for (const { pose, prepared } of shapeBounds(read(resolve(support).pose))) {
      const placed = relative(pose);
      for (const bounds of prepared)
        clearance = Math.max(
          clearance,
          bounds(placed).max.x + body.measure.forearmRadius,
        );
    }
    if (clearance <= old) return wrist;
    const behind = Math.min(radius, clearance);
    const toward = AutoMovieEngineVector3.addScaled(
      AutoMovieEngineVector3.addScaled(pivot, rear, behind),
      up,
      Math.sqrt(Math.max(0, radius * radius - behind * behind)),
    );
    return prepareHumanGraspRoll(pivot, axis, toward)(wrist);
  };
}

/** Bind the supporting thigh and shank the crossing arm passes above. */
export function prepareWardrobeFootCrossing(
  context: IAutoMovieMotionHumanActionContext<object>,
  hand: AutoMovieHumanSide,
): (posture: IAutoMovieMotionHumanPosture) => IWardrobeFootCrossing {
  const { body }: IAutoMovieMotionHumanActionContext<object> = context;
  const thigh: AutoMovieHumanoidBone = `${hand}UpperLeg`;
  const shank: AutoMovieHumanoidBone = `${hand}LowerLeg`;
  const other: AutoMovieHumanSide = hand === "left" ? "right" : "left";
  const workingShoulder = preparePickUpPostureShoulder(context, hand);
  const oppositeShoulder = preparePickUpPostureShoulder(context, other);
  const trunk: readonly AutoMovieHumanoidBone[] = ["hips", "spine", "chest"];
  const obstacles: readonly AutoMovieHumanoidBone[] = [thigh, shank, ...trunk];
  const segments = body.colliders.segments.filter(
    ({ bone }) => obstacles.some((part) => part === bone),
  );
  const place = prepareHumanColliderPlacementPlace(segments, ({ shapes }) =>
    shapes.map(AutoMovieEnginePhysics.preparePhysicalShapeBounds),
  );
  const resolve = prepareResolveHumanPosture(body, obstacles);
  const read = preparePoseBones(body, obstacles);
  const index: number = AutoMovieEngineBoneIndex[thigh];
  return (posture): IWardrobeFootCrossing => {
    const bones: IAutoMovieResolvedBones = read(resolve(posture).pose);
    const shoulderLine: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      workingShoulder(posture),
      oppositeShoulder(posture),
    );
    const axis: IAutoMovieVector3 = AutoMovieEngineVector3.normalize({
      ...shoulderLine,
      y: 0,
    });
    const frame = AutoMovieEngineRigidTransform.prepareRelative({
      position: { x: 0, y: 0, z: 0 },
      rotation: AutoMovieEngineMath.rotationBetween({ x: 1, y: 0, z: 0 }, axis),
    });
    let top: number = bones[index]!.worldPosition.y;
    let outside: number = AutoMovieEngineVector3.dot(
      bones[index]!.worldPosition,
      axis,
    );
    for (const { bone, pose, prepared } of place(bones)) {
      const lateral: IAutoMovieRigidTransform = frame(pose);
      for (const bounds of prepared) {
        outside = Math.max(outside, bounds(lateral).max.x);
        if (bone === thigh || bone === shank)
          top = Math.max(top, bounds(pose).max.y);
      }
    }
    return { top, outside, axis };
  };
}

interface IWardrobeFootCrossing {
  top: number;
  outside: number;
  axis: IAutoMovieVector3;
}

/** Read the forward support plane of the posed body along the footwear. */
export function prepareWardrobeFootFront(
  body: IAutoMovieMotionHumanBody,
): (posture: IAutoMovieMotionHumanPosture, forward: IAutoMovieVector3) => number {
  const parts: readonly AutoMovieHumanoidBone[] = [
    "hips",
    "spine",
    "chest",
    "upperChest",
    "neck",
    "head",
    "leftUpperLeg",
    "leftLowerLeg",
    "rightUpperLeg",
    "rightLowerLeg",
  ];
  const resolve = prepareResolveHumanPosture(body, parts);
  const read = preparePoseBones(body, parts);
  const place = prepareHumanColliderPlacementPlace(
    body.colliders.segments.filter(({ bone }) =>
      parts.some((part) => part === bone),
    ),
    ({ shapes }) => shapes.map(AutoMovieEnginePhysics.preparePhysicalShapeBounds),
  );
  return (posture, forward) => {
    const relative = AutoMovieEngineRigidTransform.prepareRelative({
      position: { x: 0, y: 0, z: 0 },
      rotation: AutoMovieEngineMath.rotationBetween(
        { x: 1, y: 0, z: 0 },
        forward,
      ),
    });
    let front: number = -Infinity;
    for (const { pose, prepared } of place(read(resolve(posture).pose))) {
      const frame = relative(pose);
      for (const bounds of prepared)
        front = Math.max(front, bounds(frame).max.x);
    }
    return front;
  };
}

/** Read the upper-arm center's lateral clearance from the posed working leg. */
export function prepareWardrobeFootOutboard(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  shoulder: IAutoMovieVector3,
  outward: IAutoMovieVector3,
): (posture: IAutoMovieMotionHumanPosture) => number {
  const thigh: AutoMovieHumanoidBone = `${side}UpperLeg`;
  const shank: AutoMovieHumanoidBone = `${side}LowerLeg`;
  const requested: readonly AutoMovieHumanoidBone[] = [thigh, shank];
  const resolve = prepareResolveHumanPosture(body, requested);
  const read = preparePoseBones(body, requested);
  const lateral = AutoMovieEngineRigidTransform.prepareRelative({
    position: shoulder,
    rotation: AutoMovieEngineMath.rotationBetween(
      { x: 1, y: 0, z: 0 },
      outward,
    ),
  });
  const segments = body.colliders.segments.filter(
    (segment) => segment.bone === thigh || segment.bone === shank,
  );
  const place = prepareHumanColliderPlacementPlace(segments, ({ shapes }) =>
    shapes.map(AutoMovieEnginePhysics.preparePhysicalShapeBounds),
  );
  return (posture): number => {
    let outside: number = 0;
    for (const { pose, prepared } of place(read(resolve(posture).pose))) {
      const frame: IAutoMovieRigidTransform = lateral(pose);
      for (const bounds of prepared)
        outside = Math.max(
          outside,
          bounds(frame).max.x + body.measure.upperArmRadius,
        );
    }
    return outside;
  };
}

/** Bind the displayed hand and digits as fixed geometry on their wrist. */
export function prepareWardrobeFootHandEnvelope(
  body: IAutoMovieMotionHumanBody,
  hand: AutoMovieHumanSide,
  pose: IAutoMoviePose,
): IWardrobeFootHandEnvelope {
  const wristBone: AutoMovieHumanoidBone = `${hand}Hand`;
  const segments = body.colliders.segments.filter(
    ({ bone }) =>
      bone === wristBone ||
      (bone.startsWith(hand) &&
        HumanArmClearance.DIGITS.test(bone) &&
        AutoMovieEngineBoneIndex[bone as AutoMovieHumanoidBone] !== undefined),
  );
  const bones: IAutoMovieResolvedBones = preparePoseBones(
    body,
    [wristBone, ...segments.map(({ bone }) => bone as AutoMovieHumanoidBone)],
  )(pose);
  const wrist: IAutoMovieRigidTransform = AutoMovieEngineRigidTransform.bone(
    bones[AutoMovieEngineBoneIndex[wristBone]]!,
  );
  const local = AutoMovieEngineRigidTransform.prepareRelative(wrist);
  const place = prepareHumanColliderPlacementPlace(segments, ({ shapes }) =>
    shapes.map(AutoMovieEnginePhysics.preparePhysicalShapeBounds),
  );
  const parts = place(bones).map(({ bone, pose: world, prepared }) => ({
    digit: bone !== wristBone,
    world,
    local: local(world),
    bounds: prepared,
  }));
  function height(
    shoe: IAutoMovieRigidTransform,
    placed?: IAutoMovieRigidTransform,
  ): number {
    const relative = AutoMovieEngineRigidTransform.prepareRelative(shoe);
    const carry = placed === undefined
      ? undefined
      : AutoMovieEngineRigidTransform.prepareCompose(relative(placed));
    let top: number = 0;
    for (const part of parts) {
      if (!part.digit) continue;
      const frame: IAutoMovieRigidTransform = carry === undefined
        ? relative(part.world)
        : carry(part.local);
      for (const bounds of part.bounds)
        top = Math.max(top, bounds(frame).max.y);
    }
    return top;
  }
  function lowest(rotation: IAutoMovieQuaternion, axis?: IAutoMovieVector3): number {
    const carry = AutoMovieEngineRigidTransform.prepareCompose({
      position: { x: 0, y: 0, z: 0 },
      rotation: axis === undefined
        ? rotation
        : AutoMovieEngineQuaternion.multiply(
            AutoMovieEngineQuaternion.inverse(
              AutoMovieEngineMath.rotationBetween({ x: 1, y: 0, z: 0 }, axis),
            ),
            rotation,
          ),
    });
    let bottom: number = 0;
    for (const part of parts) {
      const frame: IAutoMovieRigidTransform = carry(part.local);
      for (const bounds of part.bounds) {
        const { min } = bounds(frame);
        bottom = Math.min(bottom, axis === undefined ? min.y : min.x);
      }
    }
    return bottom;
  }
  return { height, lowest };
}

interface IWardrobeFootHandEnvelope {
  /** Height of the fingers in the shoe frame, as entered or on a placed wrist. */
  height(shoe: IAutoMovieRigidTransform, wrist?: IAutoMovieRigidTransform): number;
  /** Minimum wrist-relative hand surface projected onto up or a supplied axis. */
  lowest(rotation: IAutoMovieQuaternion, axis?: IAutoMovieVector3): number;
}

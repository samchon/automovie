import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineHingedArmSwivel,
  AutoMovieEngineHumanoidRestFrame,
  AutoMovieEngineKinematics,
  AutoMovieEngineMotionPlanting,
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieHingedChainGeometry,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieVector3,
} from "@automovie/interface";

import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import { FitSeatedAnkleCrossData } from "./FitSeatedAnkleCrossData";
import { fitSeatedAnkleCrossShape } from "./fitSeatedAnkleCrossShape";
import { fitSeatedAnkleCrossSweep } from "./fitSeatedAnkleCrossSweep";

/*
 * Fit the ankle against the carrying leg's posed body; first travel outside
 * that leg, then over it, then settle vertically into its bearing region. The
 * seat, supporting leg, and planted foot keep the entry pose throughout.
 */
export function fitSeatedAnkleCross(
  body: IAutoMovieMotionHumanBody,
  entry: IAutoMovieMotionHumanEntryState,
  side: AutoMovieHumanSide,
  outward: IAutoMovieVector3,
  fitGap: number,
): readonly ILegPose[] | undefined {
  const carried = side === "left" ? "right" : "left";
  const upper = `${side}UpperLeg` as const;
  const lower = `${side}LowerLeg` as const;
  const foot = `${side}Foot` as const;
  const otherUpper = `${carried}UpperLeg` as const;
  const otherLower = `${carried}LowerLeg` as const;
  const upperAxes = body.poseResolution.jointAxes[upper];
  const lowerAxes = body.poseResolution.jointAxes[lower];
  if (upperAxes?.rotationOrder !== "flexion-abduction-twist") return undefined;

  const before = preparePoseBones(body)(entry.pose);
  const bearing = before[AutoMovieEngineBoneIndex[otherLower]]!.worldPosition;
  const chain = AutoMovieEngineMotionPlanting.prepareChainPlant(
    {
      skeleton: body.skeleton,
      pose: entry.pose,
      chain: { upper, lower, effector: foot },
      topology: body.topology,
      jointAxes: body.poseResolution.jointAxes,
      restFrames: AutoMovieEngineHumanoidRestFrame,
    },
    body.poseResolution,
  );
  const range = chain?.upperDomain.constraint;
  const hinge = chain?.lowerDomain.constraint?.flexion;
  if (
    !chain ||
    !range?.flexion ||
    !range.abduction ||
    !range.twist ||
    !hinge ||
    range.swingTwist ||
    chain.lowerDomain.constraint?.swingTwist ||
    chain.lowerDomain.constraint?.swingDeg !== undefined ||
    [range.flexion, range.abduction].some(
      ({ min, max }) => min <= -180 || max >= 180,
    )
  )
    return undefined;
  const startHip = entry.pose.joints.find((joint) => joint.bone === upper);
  const startKnee = entry.pose.joints.find((joint) => joint.bone === lower);
  if (!startHip || !startKnee) return undefined;
  const start: ILegPose = {
    hip: startHip,
    knee: startKnee,
  };
  const carryReader = fitSeatedAnkleCrossShape.readShapes(body, [
    otherUpper,
    otherLower,
    `${carried}Foot`,
    `${carried}Toes`,
  ]);
  const carry = carryReader.read(before);
  // The carrying leg's thigh and shin, the shapes the ankle crosses over.
  const carriedLegs = carry.filter(
    (item) => item.bone === otherUpper || item.bone === otherLower,
  );
  const surface = upperSurface(carriedLegs, bearing);
  const moving: readonly AutoMovieHumanoidBone[] = [
    upper,
    lower,
    foot,
    `${side}Toes`,
  ];
  const movingReader = fitSeatedAnkleCrossShape.readShapes(body, moving);
  const readMoving = movingReader.read;
  // The distance of each carrying collider to each moving one, by slot.
  const distances = fitSeatedAnkleCrossShape.prepareDistances(
    carryReader.shapes,
    movingReader.shapes,
  );
  const posedMoving: ReturnType<typeof preparePoseBones> = preparePoseBones(
    body,
    moving,
  );
  const standingFoot = readMoving(before).filter(({ bone }) => bone === foot);
  if (!surface || standingFoot.length === 0) return undefined;
  const outlineHeight =
    before[AutoMovieEngineBoneIndex[foot]]!.worldPosition.y -
    Math.min(
      ...standingFoot.map(
        ({ pose, shape }) =>
          AutoMovieEnginePhysics.preparePhysicalShapeBounds(shape)(pose).min.y,
      ),
    );
  if (outlineHeight <= 0) return undefined;

  const check = AutoMovieEngineKinematics.prepareClampPose(
    body.skeleton,
  ).joints;
  function admits(leg: ILegPose): boolean {
    return [leg.hip, leg.knee].every((joint) => {
      const accepted = check(joint);
      return FitSeatedAnkleCrossData.ANGLES.every(
        (angle) =>
          Math.abs((joint[angle] ?? 0) - (accepted[angle] ?? 0)) < 1e-8,
      );
    });
  }
  // A reading places the moving leg alone: its shapes, its knee and its
  // ankle are all it reads, and a requested bone's frame is the full pose's.
  function read(leg: ILegPose): IReading {
    const frames = posedMoving({
      ...entry.pose,
      joints: entry.pose.joints.map((joint) =>
        joint.bone === upper
          ? leg.hip
          : joint.bone === lower
            ? leg.knee
            : joint,
      ),
    });
    return {
      moving: readMoving(frames),
      ankle: frames[AutoMovieEngineBoneIndex[foot]]!.worldPosition,
      order: AutoMovieEngineVector3.dot(
        AutoMovieEngineVector3.subtract(
          frames[AutoMovieEngineBoneIndex[lower]]!.worldPosition,
          bearing,
        ),
        outward,
      ),
    };
  }
  // The adjoining thigh hulls overlap in an ordinary seated entry. All
  // independent leg pairs remain subject to the sweep clearance test.
  const pairClearance = fitSeatedAnkleCrossSweep(
    carry,
    surface.normal,
    distances,
  );
  function clearance(reading: IReading, sweep: number): number {
    let nearest = reading.order;
    for (const moving of reading.moving) {
      nearest = Math.min(nearest, moving.bounds.min.y);
      for (const [index, fixed] of carry.entries()) {
        if (moving.bone === upper && fixed.bone === otherUpper) continue;
        const separated = fitSeatedAnkleCrossShape.boundsGap(
          fixed.bounds,
          moving.bounds,
        );
        nearest = Math.min(
          nearest,
          separated > 0 ? separated : pairClearance(index, moving, sweep),
        );
      }
    }
    return nearest;
  }
  const geometry: IAutoMovieHingedChainGeometry = {
    upper: chain.upper,
    midOffset: chain.lowerOffset,
    midRest: chain.lowerRotation,
    endOffset: chain.effectorOffset,
    hinge: AutoMovieEngineQuaternion.rotateVector(
      AutoMovieEngineQuaternion.inverse(chain.lower.worldRotation),
      chain.hinge,
    ),
    target: { ...bearing, y: surface.y + outlineHeight / 2 },
    range: {
      min: hinge.min * FitSeatedAnkleCrossData.RAD,
      max: hinge.max * FitSeatedAnkleCrossData.RAD,
    },
  };
  // Bound after narrowing: the hoisted `at` below reads the prepared plant.
  const planted: NonNullable<
    ReturnType<typeof AutoMovieEngineMotionPlanting.prepareChainPlant>
  > = chain;
  const swivelOf: ReturnType<
    ReturnType<typeof AutoMovieEngineHingedArmSwivel.prepare>
  > = AutoMovieEngineHingedArmSwivel.prepare({
    midOffset: geometry.midOffset,
    midRest: geometry.midRest,
    endOffset: geometry.endOffset,
    hinge: geometry.hinge,
  })(geometry.upper);
  const hipOf: ReturnType<
    typeof AutoMovieEngineKinematics.prepareDecomposeJointRotation
  > = AutoMovieEngineKinematics.prepareDecomposeJointRotation(
    upperAxes,
    AutoMovieEngineHumanoidRestFrame[upper],
    planted.upperDomain,
  );
  const kneeOf: ReturnType<
    typeof AutoMovieEngineKinematics.prepareDecomposeJointRotation
  > = AutoMovieEngineKinematics.prepareDecomposeJointRotation(
    lowerAxes,
    AutoMovieEngineHumanoidRestFrame[lower],
    planted.lowerDomain,
  );
  function at(target: IAutoMovieVector3, swivel: number): ILegPose | undefined {
    const aimed = swivelOf.target(target, geometry.range);
    const branch = aimed.branches()?.find(
      ({ shortfall }) => shortfall <= fitGap,
    );
    if (!branch) return undefined;
    const fit = aimed.pose(branch.theta)(swivel);
    const leg = {
      hip: {
        bone: upper,
        ...hipOf(fit.upper),
      },
      knee: {
        bone: lower,
        ...kneeOf(fit.lower),
      },
    };
    return admits(leg) ? leg : undefined;
  }
  // Read the exact displacement bound from the pose's shape extents. The
  // radii remain valid in all the subsequent rigid rotations about the bone.
  function radius(
    frame: IAutoMovieVector3,
    row: fitSeatedAnkleCrossShape.IShape,
  ): number {
    const { min, max } = row.bounds;
    return Math.hypot(
      Math.max(Math.abs(min.x - frame.x), Math.abs(max.x - frame.x)),
      Math.max(Math.abs(min.y - frame.y), Math.abs(max.y - frame.y)),
      Math.max(Math.abs(min.z - frame.z), Math.abs(max.z - frame.z)),
    );
  }
  const neutral = readMoving(before);
  const ankleAtEntry = before[AutoMovieEngineBoneIndex[foot]]!.worldPosition;
  const footRadius = Math.max(
    ...neutral
      .filter(({ bone }) => bone === foot || bone === `${side}Toes`)
      .map((row) => radius(ankleAtEntry, row)),
  );
  const kneeRadius = Math.max(
    AutoMovieEngineVector3.length(chain.effectorOffset) + footRadius,
    ...neutral
      .filter(({ bone }) => bone === lower)
      .map((row) =>
        radius(before[AutoMovieEngineBoneIndex[lower]]!.worldPosition, row),
      ),
  );
  const hipRadius = Math.max(
    AutoMovieEngineVector3.length(chain.lowerOffset) + kneeRadius,
    ...neutral
      .filter(({ bone }) => bone === upper)
      .map((row) =>
        radius(before[AutoMovieEngineBoneIndex[upper]]!.worldPosition, row),
      ),
  );
  // The single-turn hip swing cap is a convex region: log(cos(flexion / 2))
  // + log(cos(abduction / 2)) is concave. Linear angles between admitted
  // endpoints therefore stay inside ROM.
  function certify(a: ILegPose, b: ILegPose): boolean {
    const bound =
      FitSeatedAnkleCrossData.RAD *
      (hipRadius * angleTravel(a.hip, b.hip) +
        kneeRadius * angleTravel(a.knee, b.knee));
    const between = fitSeatedAnkleCross.prepareInterpolate(a, b);
    function visit(from: number, to: number): boolean {
      const middle = (from + to) / 2;
      const placed = between(middle);
      if (!admits(placed)) return false;
      const allowance = (bound * (to - from)) / 2;
      const gap = clearance(read(placed), allowance);
      if (gap <= 0) return false;
      if (gap > (bound * (to - from)) / 2) return true;
      if (bound * (to - from) < FitSeatedAnkleCrossData.SURFACE_PRECISION / 8)
        return false;
      return visit(from, middle) && visit(middle, to);
    }
    return visit(0, 1);
  }

  // Choose the bearing position itself from the convex body witnesses. Try
  // both sides of the chart seam, in the engine's normal swivel increments.
  for (let step = 0; step < 360 / AutoMovieEngineHingedArmSwivel.STEP; ++step) {
    const swivel =
      Math.ceil(step / 2) *
      (step % 2 === 0 ? -1 : 1) *
      AutoMovieEngineHingedArmSwivel.STEP;
    let target = geometry.target;
    for (let correction = 0; correction < 12; ++correction) {
      const end = at(target, swivel);
      if (!end) break;
      const positioned = read(end);
      if (
        AutoMovieEngineVector3.distance(target, positioned.ankle) > fitGap ||
        positioned.order <= 0
      )
        break;
      const contact = Math.min(
        ...carriedLegs
          .flatMap((fixed) =>
            positioned.moving
              .filter((row) => row.bone === lower || row.bone === foot)
              .map((moving) =>
                distances[fixed.slot]![moving.slot]!(fixed.pose, moving.pose),
              ),
          ),
      );
      if (
        contact >= FitSeatedAnkleCrossData.SURFACE_PRECISION / 2 &&
        contact <= FitSeatedAnkleCrossData.SURFACE_PRECISION
      ) {
        const over = liftedAbove(end, positioned, outlineHeight, admits, read);
        if (!over || !certify(over, end)) break;
        for (const abduction of [range.abduction.max, range.abduction.min]) {
          for (
            let flexion = over.hip.flexion ?? 0;
            flexion <= range.flexion.max;
            flexion += AutoMovieEngineHingedArmSwivel.STEP
          ) {
            const opened: ILegPose = {
              hip: { ...over.hip, flexion, abduction, twist: 0 },
              knee: end.knee,
            };
            if (
              admits(start) &&
              admits(opened) &&
              certify(start, opened) &&
              certify(opened, over)
            )
              return [start, opened, over, end];
          }
        }
        break;
      }
      target = {
        ...target,
        y:
          target.y +
          (FitSeatedAnkleCrossData.SURFACE_PRECISION * 0.75 - contact) /
            surface.normal.y,
      };
    }
  }
  return undefined;
}

/*
 * Interpolate the exact joint-space curve admitted by the fit.
 */
export namespace fitSeatedAnkleCross {
  /*
   * Prepare the sampling of one fitted segment independently of its downstream
   * timing: each angle's start and its change to the segment's end are fixed.
   * Timing is a separate concern from the certified segment's angle curve.
   */
  export function prepareInterpolate(
    a: ILegPose,
    b: ILegPose,
  ): (t: number) => ILegPose {
    function between(
      from: IAutoMovieJointPose,
      to: IAutoMovieJointPose,
    ): (t: number) => IAutoMovieJointPose {
      // An angle's start and its change to the end.
      const start = {
        flexion: from.flexion ?? 0,
        abduction: from.abduction ?? 0,
        twist: from.twist ?? 0,
      };
      const change = {
        flexion: (to.flexion ?? 0) - (from.flexion ?? 0),
        abduction: (to.abduction ?? 0) - (from.abduction ?? 0),
        twist: (to.twist ?? 0) - (from.twist ?? 0),
      };
      return (t: number): IAutoMovieJointPose => ({
        bone: from.bone,
        flexion: start.flexion + change.flexion * t,
        abduction: start.abduction + change.abduction * t,
        twist: start.twist + change.twist * t,
      });
    }
    const hip = between(a.hip, b.hip);
    const knee = between(a.knee, b.knee);
    return (t: number): ILegPose => ({ hip: hip(t), knee: knee(t) });
  }
}

function angleTravel(a: IAutoMovieJointPose, b: IAutoMovieJointPose): number {
  return FitSeatedAnkleCrossData.ANGLES.reduce(
    (total, angle) => total + Math.abs((a[angle] ?? 0) - (b[angle] ?? 0)),
    0,
  );
}

function upperSurface(
  rows: readonly fitSeatedAnkleCrossShape.IShape[],
  station: IAutoMovieVector3,
): IUpperSurfaceResult | undefined {
  let top: ReturnType<typeof upperSurface>;
  for (const { pose, shape, bounds } of rows) {
    const { min, max } = bounds;
    if (
      min.x > station.x ||
      station.x > max.x ||
      min.z > station.z ||
      station.z > max.z
    )
      continue;
    const nearest: ReturnType<
      typeof AutoMovieEnginePhysics.preparePhysicalShapeNearest
    > = AutoMovieEnginePhysics.preparePhysicalShapeNearest(shape);
    for (
      let y = max.y + FitSeatedAnkleCrossData.SURFACE_PRECISION;
      y >= min.y;
    ) {
      const point = { ...station, y };
      const result = nearest(pose, point, point);
      if (result.distance <= FitSeatedAnkleCrossData.SURFACE_PRECISION) {
        if (result.normal.y > 0 && (top === undefined || y > top.y))
          top = { y, normal: result.normal };
        break;
      }
      y -= result.distance;
    }
  }
  return top;
}

function liftedAbove(
  end: ILegPose,
  contact: IReading,
  height: number,
  admits: (leg: ILegPose) => boolean,
  read: (leg: ILegPose) => IReading,
): ILegPose | undefined {
  // Move over the carrying leg with the shin already in its landing
  // orientation. Lift by one measured ankle half-outline before crossing.
  function lift(flexion: number): ILegPose {
    return {
      ...end,
      hip: { ...end.hip, flexion },
    };
  }
  const origin = end.hip.flexion ?? 0;
  const from = contact.ankle;
  for (const sign of [1, -1]) {
    for (
      let amount = AutoMovieEngineHingedArmSwivel.STEP;
      amount <= 180;
      amount += AutoMovieEngineHingedArmSwivel.STEP
    ) {
      const over = lift(origin + sign * amount);
      if (!admits(over)) break;
      const raised = read(over).ankle;
      if (raised.y <= from.y) break;
      if (raised.y - from.y >= height / 2) return over;
    }
  }
  return undefined;
}

interface ILegPose {
  hip: IAutoMovieJointPose;
  knee: IAutoMovieJointPose;
}

interface IReading {
  moving: fitSeatedAnkleCrossShape.IShape[];
  ankle: IAutoMovieVector3;
  order: number;
}

/*
 * The record of `IUpperSurfaceResult`'s site.
 */
type IUpperSurfaceResult = { y: number; normal: IAutoMovieVector3 };

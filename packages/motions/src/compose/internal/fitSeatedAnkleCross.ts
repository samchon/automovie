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
  station?: IAutoMovieVector3,
  report?: (detail: string) => void,
): readonly ILegPose[] | undefined {
  let furthest = 0;
  let failure = "no bearing pose has a certified approach from the entry";
  function refuse(detail: string = failure): undefined {
    report?.(detail);
    return undefined;
  }
  function record(stage: number, detail: string): void {
    furthest = stage;
    failure = detail;
  }

  const carried = side === "left" ? "right" : "left";
  const upper = `${side}UpperLeg` as const;
  const lower = `${side}LowerLeg` as const;
  const foot = `${side}Foot` as const;
  const otherUpper = `${carried}UpperLeg` as const;
  const otherLower = `${carried}LowerLeg` as const;
  const upperAxes = body.poseResolution.jointAxes[upper];
  const lowerAxes = body.poseResolution.jointAxes[lower];
  if (upperAxes?.rotationOrder !== "flexion-abduction-twist")
    return refuse(
      "the raised hip needs a calibrated flexion-abduction-twist chart",
    );
  if (lowerAxes === undefined) return refuse("the raised knee has no joint axes");

  const before = preparePoseBones(body)(entry.pose);
  const bearing = before[AutoMovieEngineBoneIndex[otherLower]]!.worldPosition;
  const chain = AutoMovieEngineMotionPlanting.prepareChainPlant(
    {
      skeleton: body.skeleton,
      chain: { upper, lower, effector: foot },
      topology: body.topology,
      jointAxes: body.poseResolution.jointAxes,
      restFrames: AutoMovieEngineHumanoidRestFrame,
    },
    body.poseResolution,
  )(entry.pose);
  const range = chain?.upperDomain.constraint;
  const hinge = chain?.lowerDomain.constraint?.flexion;
  if (
    !chain ||
    !range?.flexion ||
    !range.abduction ||
    !range.twist ||
    !hinge ||
    range.swingTwist ||
    chain.lowerDomain.constraint?.abductionFlexed ||
    chain.lowerDomain.constraint?.swingTwist ||
    chain.lowerDomain.constraint?.swingDeg !== undefined ||
    [range.flexion, range.abduction].some(
      ({ min, max }) => min <= -180 || max >= 180,
    )
  )
    return refuse("the hip and knee ranges do not define a supported hinged leg");
  const startHip = entry.pose.joints.find((joint) => joint.bone === upper);
  const startKnee = entry.pose.joints.find((joint) => joint.bone === lower);
  if (!startHip || !startKnee)
    return refuse("the seated entry does not supply both hip and knee poses");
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
  const bearingShapes = station === undefined
    ? carriedLegs
    : carriedLegs.filter(({ bone }) => bone === otherUpper);
  const seat = station ?? bearing;
  const surface = upperSurface(bearingShapes, seat);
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
  const neutral = readMoving(before);
  const standingFoot = neutral.filter(({ bone }) => bone === foot);
  if (!surface)
    return refuse(
      `no upward bearing surface at ${JSON.stringify(seat)} on ${otherUpper} (${
        bearingShapes.map(({ bone, bounds }) => JSON.stringify({ bone, bounds })).join(", ")
      })`,
    );
  if (standingFoot.length === 0)
    return refuse(`the seated entry has no posed ${foot} collider`);
  const outlineHeight =
    before[AutoMovieEngineBoneIndex[foot]]!.worldPosition.y -
    Math.min(
      ...standingFoot.map(({ bounds }) => bounds.min.y),
    );
  if (outlineHeight <= 0)
    return refuse(`the ${foot} collider has no positive depth below the ankle (${outlineHeight} m)`);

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
  if (!admits(start)) return refuse("the entered hip or knee exceeds its range");
  // A reading places the moving leg alone: its shapes, its knee and its
  // ankle are all it reads, and a requested bone's frame is the full pose's.
  // The synchronous pose reader keeps nothing from a candidate. Retain the
  // fixed joints and write only the two selected entries for each fit probe.
  const candidate = { ...entry.pose, joints: entry.pose.joints.slice() };
  const names = candidate.joints.map(({ bone }) => bone);
  const hipSlot = names.lastIndexOf(upper);
  const kneeSlot = names.lastIndexOf(lower);
  const footIndex = AutoMovieEngineBoneIndex[foot];
  function framesOf(leg: ILegPose): ReturnType<typeof posedMoving> {
    candidate.joints[hipSlot] = leg.hip;
    candidate.joints[kneeSlot] = leg.knee;
    return posedMoving(candidate);
  }
  function read(leg: ILegPose): IReading {
    const frames = framesOf(leg);
    return {
      moving: readMoving(frames),
      ankle: frames[footIndex]!.worldPosition,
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
    movingReader.shapes,
    surface.normal,
    distances,
  );
  let clearanceMoving: AutoMovieHumanoidBone | undefined;
  let clearanceFixed: AutoMovieHumanoidBone | undefined;
  function clearance(reading: IReading, sweep: number): number {
    let nearest = reading.order;
    clearanceMoving = undefined;
    clearanceFixed = undefined;
    for (const moving of reading.moving) {
      if (report !== undefined && moving.bounds.min.y < nearest) {
        clearanceMoving = moving.bone;
        clearanceFixed = undefined;
      }
      nearest = Math.min(nearest, moving.bounds.min.y);
      for (const [index, fixed] of carry.entries()) {
        if (moving.bone === upper && fixed.bone === otherUpper) continue;
        const separated = fitSeatedAnkleCrossShape.boundsGap(
          fixed.bounds,
          moving.bounds,
        );
        const gap = separated > 0
          ? separated
          : pairClearance(index, moving, sweep);
        if (report !== undefined && gap < nearest) {
          clearanceMoving = moving.bone;
          clearanceFixed = fixed.bone;
        }
        nearest = Math.min(nearest, gap);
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
    target: { ...seat, y: surface.y + outlineHeight / 2 },
    range: {
      min: hinge.min * FitSeatedAnkleCrossData.RAD,
      max: hinge.max * FitSeatedAnkleCrossData.RAD,
    },
  };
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
    chain.upperDomain,
  );
  const kneeOf: ReturnType<
    typeof AutoMovieEngineKinematics.prepareDecomposeJointRotation
  > = AutoMovieEngineKinematics.prepareDecomposeJointRotation(
    lowerAxes,
    AutoMovieEngineHumanoidRestFrame[lower],
    chain.lowerDomain,
  );
  function prepareAt(target: IAutoMovieVector3) {
    const aimed = swivelOf.target(target, geometry.range);
    const branches = aimed.branches();
    const branch = branches?.find(({ shortfall }) => shortfall <= fitGap);
    if (branch === undefined && report !== undefined && furthest < 1)
      record(1, `the knee hinge cannot reach ${JSON.stringify(target)} (shortfall ${
        branches?.length ? Math.min(...branches.map(({ shortfall }) => shortfall)) : "unavailable"
      } m, limit ${fitGap} m)`);
    return branch === undefined ? undefined : aimed.pose(branch.theta);
  }
  function at(
    close: NonNullable<ReturnType<typeof prepareAt>>,
    swivel: number,
  ): ILegPose | undefined {
    const fit = close(swivel);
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
    if (admits(leg)) return leg;
    if (report !== undefined && furthest < 2)
      record(2, `the fitted hip or knee exceeds its range at swivel ${swivel} degrees (${JSON.stringify(leg)})`);
    return undefined;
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
  const abductionBreaks: readonly number[] =
    range.abductionFlexed === undefined || range.abductionFlexed === null
      ? []
      : [0, range.abductionFlexed.flexion];
  // The clinical swing cap is convex since the sum of log cosines of the
  // half-angles is concave. The flexion-dependent abduction ceiling is
  // linear between its two breakpoints, which also need admission.
  function certify(a: ILegPose, b: ILegPose, stage: number, motion: string): boolean {
    const bound =
      FitSeatedAnkleCrossData.RAD *
      (hipRadius * angleTravel(a.hip, b.hip) +
        kneeRadius * angleTravel(a.knee, b.knee));
    const between = fitSeatedAnkleCross.prepareInterpolate(a, b);
    const from: number = a.hip.flexion ?? 0;
    const change: number = (b.hip.flexion ?? 0) - from;
    if (change !== 0) for (const boundary of abductionBreaks) {
      const share: number = (boundary - from) / change;
      if (0 < share && share < 1 && !admits(between(share))) {
        if (report !== undefined && furthest < stage)
          record(stage, `${motion} exceeds the allowed hip range at progress ${share}`);
        return false;
      }
    }
    function visit(from: number, to: number): boolean {
      const middle = (from + to) / 2;
      const placed = between(middle);
      if (!admits(placed)) {
        if (report !== undefined && furthest < stage)
          record(stage, `${motion} exceeds the allowed hip or knee range at progress ${middle}`);
        return false;
      }
      const allowance = (bound * (to - from)) / 2;
      const gap = clearance(read(placed), allowance);
      if (gap > allowance) return true;
      if (gap <= 0 || 2 * allowance < FitSeatedAnkleCrossData.SURFACE_PRECISION / 8) {
        if (report !== undefined && furthest < stage) {
          const part = clearanceMoving === undefined
            ? "raised knee side"
            : `${clearanceMoving} against ${clearanceFixed ?? "the floor"}`;
          record(
            stage,
            `${motion} at progress ${middle} gives ${gap} m for ${part} with a ${allowance} m swept bound`,
          );
        }
        return false;
      }
      return visit(from, middle) && visit(middle, to);
    }
    return visit(0, 1);
  }

  // Choose the bearing position itself from the convex body witnesses. Try
  // both sides of the chart seam, in the engine's normal swivel increments.
  const initial = prepareAt(geometry.target);
  if (initial === undefined) return refuse();
  for (let step = 0; step < 360 / AutoMovieEngineHingedArmSwivel.STEP; ++step) {
    const swivel =
      Math.ceil(step / 2) *
      (step % 2 === 0 ? -1 : 1) *
      AutoMovieEngineHingedArmSwivel.STEP;
    let target = geometry.target;
    let close: ReturnType<typeof prepareAt> = initial;
    for (let correction = 0; correction < 12 && close !== undefined; ++correction) {
      const end = at(close, swivel);
      if (!end) break;
      const positioned = read(end);
      const gap = AutoMovieEngineVector3.distance(target, positioned.ankle);
      if (gap > fitGap || positioned.order <= 0) {
        if (report !== undefined && furthest < 3)
          record(3, `the placed ankle misses by ${gap} m or the raised knee is on the wrong side (${positioned.order} m outward) at swivel ${swivel} degrees`);
        break;
      }
      const contact = Math.min(
        ...bearingShapes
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
        let lifted = false;
        for (const over of liftedAbove(
          end,
          positioned.ankle.y,
          outlineHeight,
          admits,
          (leg) => framesOf(leg)[footIndex]!.worldPosition.y,
        )) {
          lifted = true;
          if (!certify(over, end, 6, "settling onto the bearing thigh"))
            continue;
          if (report !== undefined && furthest < 7)
            record(7, `the ankle settles at ${contact} m clearance but no opening pose admits both hip and knee`);
          const openings: ILegPose[] = [];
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
                !admits(opened) ||
                !certify(start, opened, 8, "lifting off the entry plant")
              )
                continue;
              if (certify(opened, over, 9, "crossing above the carrying leg"))
                return [start, opened, over, end];
              openings.push(opened);
            }
          }
          // Turn the shin while the knee is still outward. A single blend
          // from the open knee can bring the ankle into the thigh before it
          // has rotated into its landing orientation.
          const twist = over.hip.twist ?? 0;
          if (twist === 0) continue;
          for (const opened of openings) {
            const turned: ILegPose = {
              ...opened,
              hip: { ...opened.hip, twist },
            };
            if (
              admits(turned) &&
              certify(opened, turned, 9, "turning outside the carrying leg") &&
              certify(turned, over, 9, "crossing above the carrying leg")
            )
              return [start, opened, turned, over, end];
          }
        }
        if (!lifted && report !== undefined && furthest < 5)
          record(5, `the ankle bears at ${contact} m clearance but the fitted hip cannot lift it by ${outlineHeight / 2} m`);
        break;
      }
      if (report !== undefined && furthest < 4)
        record(4, `the vertical contact fit measured ${contact} m at swivel ${swivel} degrees`);
      target = {
        ...target,
        y:
          target.y +
          (FitSeatedAnkleCrossData.SURFACE_PRECISION * 0.75 - contact) /
            surface.normal.y,
      };
      close = correction < 11 ? prepareAt(target) : undefined;
    }
  }
  return refuse();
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

function* liftedAbove(
  end: ILegPose,
  contactY: number,
  height: number,
  admits: (leg: ILegPose) => boolean,
  ankleY: (leg: ILegPose) => number,
): Generator<ILegPose> {
  // Move over the carrying leg with the shin already in its landing
  // orientation. Try the first half-outline of lift, then the full outline
  // and the highest in-range point on the same hinge arc. Admit each path
  // separately with the exact swept bound.
  const origin = end.hip.flexion ?? 0;
  for (const sign of [1, -1]) {
    let highest = contactY;
    let highestPose: ILegPose | undefined;
    let yielded: ILegPose | undefined;
    let cleared = false;
    for (
      let amount = AutoMovieEngineHingedArmSwivel.STEP;
      amount <= 180;
      amount += AutoMovieEngineHingedArmSwivel.STEP
    ) {
      const over: ILegPose = {
        ...end,
        hip: { ...end.hip, flexion: origin + sign * amount },
      };
      if (!admits(over)) break;
      const y = ankleY(over);
      if (y <= highest) break;
      highest = y;
      highestPose = over;
      if (
        !cleared &&
        y >= contactY + (yielded === undefined ? height / 2 : height)
      ) {
        yielded = over;
        cleared = y >= contactY + height;
        yield over;
      }
    }
    if (yielded !== undefined && highestPose !== undefined && highestPose !== yielded)
      yield highestPose;
  }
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

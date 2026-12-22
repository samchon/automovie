import { AutoMovieGeometryBodySolveOperations as Solve, AutoMovieGeometryQuaternion as Q } from "@automovie/geometry";
import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

import { BodyRow } from "./BodyRow";
import type { IBodyDemand } from "./IBodyDemand";
import { turnRateRows } from "./turnRateRows";
import { turnVector } from "./turnVector";

const AXES: readonly Vector[] = [{ x: 1, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }, { x: 0, y: 0, z: 1 }];
const COMPONENTS = ["x", "y", "z"] as const;

/**
 * Prepare the rows of one instant: the ranges of every joint, the places and
 * attitudes that are held, and the mass centre over what bears it.
 *
 * What the reference already exceeds without a goal behind it, an authored joint
 * or a lean in motion, may stay but not grow.
 */
export function prepareBodyRows(body: Solve.IArticulatedBody, demand: IBodyDemand) {
  const pose: Solve.IArticulatedPose = body.open();
  pose.refer(demand.root, demand.joints);
  const { count, ranges } = body;
  const { equal, atMost, preferred } = Solve.ConstrainedRow;
  const held: Float64Array = new Float64Array(ranges.length);
  pose.range(BodyRow.degree, held, 0);
  for (const [i, { bone }] of ranges.entries()) held[i] = demand.judged.has(bone) ? 0 : Math.max(0, held[i]!);
  const entered: Vector = pose.centre();
  const support = demand.support && entered.y > demand.support.height ? demand.support.edges : [];
  const leans: number[] = support.map(({ normal, offset }) => Math.max(0, dot(normal, entered) - offset));
  const kinds: number[] = ranges.map(() => atMost);
  for (const { exact, attitude } of demand.holds)
    for (let i: number = 0; i < (attitude ? 6 : 3); ++i) kinds.push(exact ? equal : preferred);
  const balance: number = kinds.length;
  kinds.push(...support.map((): number => atMost));
  if (demand.airborne) kinds.push(equal, equal, equal);
  const group: Omit<Solve.IConstrainedGroup, "blocks"> = {
    kinds: Uint8Array.from(kinds), values: new Float64Array(kinds.length),
    slopes: new Float64Array(kinds.length * count),
  };
  const { values, slopes } = group;
  const { metre, degree } = BodyRow;

  /** Fill the values at a change of the pose. */
  function read(change: Float64Array, from: number): void {
    pose.move(change, from);
    pose.range(degree, values, 0);
    for (let i: number = 0; i < ranges.length; ++i) values[i]! -= held[i]!;
    let row: number = ranges.length;
    for (const { bone, local, target, attitude } of demand.holds) {
      const point: Vector = pose.point(bone, local);
      for (const axis of COMPONENTS) values[row++] = metre * (point[axis] - target[axis]);
      if (!attitude) continue;
      const turn: Vector = turnVector(attitude, pose.frame(bone).rotation);
      for (const axis of COMPONENTS) values[row++] = degree * turn[axis] / Q.DEG2RAD;
    }
    const centre: Vector = pose.centre();
    for (const [i, { normal, offset }] of support.entries())
      values[row++] = metre * (dot(normal, centre) - offset - leans[i]!);
    if (demand.airborne) for (const axis of COMPONENTS) values[row++] = metre * (centre[axis] - entered[axis]);
  }
  /** Fill the slopes at the change read last. */
  function slope(): void {
    slopes.fill(0);
    pose.rangeSlope(degree, slopes, 0, count);
    let row: number = ranges.length * count;
    for (const { bone, local, attitude } of demand.holds) {
      const point: Vector = pose.point(bone, local);
      for (const axis of AXES) {
        pose.pointSlope(bone, point, axis, metre, slopes, row);
        row += count;
      }
      if (!attitude) continue;
      for (const about of turnRateRows(turnVector(attitude, pose.frame(bone).rotation))) {
        pose.turnSlope(bone, about, degree, slopes, row);
        row += count;
      }
    }
    for (const { normal } of support) {
      pose.centreSlope(normal, metre, slopes, row);
      row += count;
    }
    if (demand.airborne) for (const axis of AXES) {
      pose.centreSlope(axis, metre, slopes, row);
      row += count;
    }
  }
  /** The largest excess of a range or of the mass centre at the change read last, in row scales. */
  function excess(): number {
    let most: number = 0;
    for (let i: number = 0; i < ranges.length; ++i) most = Math.max(most, values[i]!);
    for (let i: number = balance; i < values.length; ++i)
      most = Math.max(most, kinds[i] === equal ? Math.abs(values[i]!) : values[i]!);
    return most;
  }
  return { group, read, slope, excess };
}

function dot(a: Vector, b: Vector): number {
  return a.x * b.x + a.y * b.y + a.z * b.z;
}

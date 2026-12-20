import type {
  IAutoMoviePhysicalJointAxis,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import type { AutoMovieGeometryPhysicalJointChart } from "../../physics/constraint/AutoMovieGeometryPhysicalJointChart";
import { nearestCycle } from "../scalar-arithmetic/scalarArithmetic/nearestCycle";
import type { IJointChartBound } from "./IJointChartBound";
import { prepareJointChartAngles } from "./prepareJointChartAngles";
import { prepareJointChartLed } from "./prepareJointChartLed";

/** Prepare a joint's chart angles of a rotation, nearest its ranges. */
export function prepareJointChartNearest(
  joint: AutoMovieGeometryPhysicalJointChart.IJoint,
): (rotation: IAutoMovieQuaternion) => number[] {
  if (joint.order === undefined)
    throw new Error("A joint without a chart has no chart angles");
  const order: readonly IAutoMoviePhysicalJointAxis["axis"][] = joint.order;
  const bounds: readonly IJointChartBound[] = order.map(
    (axis: IAutoMoviePhysicalJointAxis["axis"]): IJointChartBound => {
      const range: AutoMovieGeometryPhysicalJointChart.IRange | undefined =
        joint.axes.find(
          (candidate: AutoMovieGeometryPhysicalJointChart.IRange): boolean =>
            candidate.axis === axis,
        );
      return {
        free: range !== undefined,
        low: range?.minimum ?? 0,
        high: range?.maximum ?? 0,
      };
    },
  );
  function excess(value: number, at: number): number {
    const bound: IJointChartBound = bounds[at]!;
    return Math.max(0, bound.low - value, value - bound.high);
  }
  const turn: number = 2 * Math.PI;
  function nearestTurn(values: readonly number[]): number[] {
    return values.map((value: number, at: number): number => {
      const lower: number = value - turn;
      const upper: number = value + turn;
      const original: number = excess(value, at);
      const below: number = excess(lower, at);
      const above: number = excess(upper, at);
      if (below < original) return above < below ? upper : lower;
      return above < original ? upper : value;
    });
  }
  const leading: number = bounds.findIndex(
    (bound: IJointChartBound): boolean => bound.free,
  );
  if (
    (leading === 1 || leading === 2) &&
    bounds.slice(leading).every((bound: IJointChartBound): boolean => bound.free)
  ) {
    const led: (rotation: IAutoMovieQuaternion) => number[] =
      prepareJointChartLed(order, leading);
    return (rotation: IAutoMovieQuaternion): number[] =>
      nearestTurn(led(rotation));
  }
  const angles: (rotation: IAutoMovieQuaternion) => number[] =
    prepareJointChartAngles(order);
  function distance(values: readonly number[]): number {
    return values.reduce(
      (sum: number, value: number, at: number): number => sum + excess(value, at),
      0,
    );
  }
  return (rotation: IAutoMovieQuaternion): number[] => {
    const first: number[] = nearestTurn(angles(rotation));
    const second: number[] = nearestTurn([
      nearestCycle(first[0]! + Math.PI, 0, turn),
      nearestCycle(Math.PI - first[1]!, 0, turn),
      nearestCycle(first[2]! + Math.PI, 0, turn),
    ]);
    return distance(second) < distance(first) ? second : first;
  };
}

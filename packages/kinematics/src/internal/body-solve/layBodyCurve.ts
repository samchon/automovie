import { AutoMovieGeometryInterpolationOperations as Interpolation } from "@automovie/geometry";

import type { IBodyCurve } from "./IBodyCurve";
import type { IBodyShare } from "./IBodyShare";
import { locateBodyNode } from "./locateBodyNode";

/** What lies on one side of a control. */
interface IBeside {
  readonly seconds: number;
  /** The next control, null where the change is zero from there on. */
  readonly control: number | null;
}

/**
 * How many times longer than the other the longer span beside a control counts at
 * most for its rate. Spans are halved, so two halvings of a neighbour stay exact.
 */
const LONGER: number = 4;

/**
 * Lay a cubic Hermite curve through controls.
 *
 * The rate at a control is that of the parabola through it and its two
 * neighbours. It is a fixed sum of the three, so a solve reads the rate that is
 * played. At a jump and at an end of the motion it is the slope to the one
 * neighbour. The parabola takes nearly all of its rate from the shorter span, and
 * a longer one would run on at it far past its other end. A span more than four
 * times as long therefore has a greater part than the parabola gives it, which
 * still leaves a straight line straight.
 *
 * Where two controls are more than two ramps apart and the reference may be
 * shown between them, the change falls to zero over one ramp and rises over
 * another, with no rate at either end of a ramp. Before the first control and
 * after the last one it falls to zero as well. Where the motion ends within the
 * ramp, or the reference may be shown nowhere on that side, it keeps its value.
 *
 * @reference numpy/numpy@eb5a552d3e (BSD-3-Clause), `numpy/lib/_function_base_impl.py`, `gradient`: the rates over
 *   uneven spans, with the one-sided ends of `edge_order` 1. Its tests are `TestGradient.test_spacing`.
 * @param props.controls Increasing in time, the left side of a jump before the right one.
 * @param props.ramp The seconds in which a change comes or goes.
 * @param props.rests Whether the reference may be shown between two times.
 */
export function layBodyCurve(props: {
  readonly controls: readonly IBodyCurve.IControl[];
  readonly ramp: number;
  readonly from: number;
  readonly to: number;
  rests(from: number, to: number): boolean;
}): IBodyCurve {
  const { controls, ramp, from, to, rests } = props;
  const nodes: IBodyCurve.INode[] = [];
  let before: IBeside | null = null;
  for (const [k, { time, side }] of controls.entries()) {
    if (k === 0 && time - ramp >= from && rests(-Infinity, time)) before = { seconds: ramp, control: null };
    if (before?.control === null) nodes.push({ time: time - before.seconds, control: null, rate: [] });
    const after: IBeside | null = beside(k);
    nodes.push({ time, control: k, rate: rate(k, before, after, side !== null || time === from || time === to) });
    if (after?.control === null) nodes.push({ time: time + after.seconds, control: null, rate: [] });
    const next: IBodyCurve.IControl | undefined = controls[k + 1];
    before = !next || !after ? null : after.control === null ? after : { seconds: after.seconds, control: k };
  }
  const times: Float64Array = Float64Array.from(nodes, ({ time }) => time);

  /** What follows a control, null at the first side of a jump and where the change keeps its value to the end. */
  function beside(k: number): IBeside | null {
    const { time } = controls[k]!;
    const next: IBodyCurve.IControl | undefined = controls[k + 1];
    if (!next) return time + ramp <= to && rests(time, Infinity) ? { seconds: ramp, control: null } : null;
    const seconds: number = next.time - time;
    if (seconds === 0) return null;
    return seconds > 2 * ramp && rests(time, next.time) ? { seconds: ramp, control: null } : { seconds, control: k + 1 };
  }
  function read(time: number, left: boolean): IBodyShare[] {
    if (!nodes.length) return [];
    const { at, inside } = locateBodyNode(times, time, left);
    const first: IBodyCurve.INode = nodes[at]!;
    if (!inside) return gather([[first, 1, 0, 0, Number(first.time === time)]]);
    const second: IBodyCurve.INode = nodes[at + 1]!;
    const seconds: number = second.time - first.time;
    const u: number = (time - first.time) / seconds;
    const value = Interpolation.cubicHermiteBasis(u, 0), slope = Interpolation.cubicHermiteBasis(u, 1);
    return gather([[first, value[0], slope[0] / seconds, value[1] * seconds, slope[1]],
      [second, value[2], slope[2] / seconds, value[3] * seconds, slope[3]]]);
  }
  return { nodes, read };
}

/** The rate at a control as a sum of it and its neighbours. */
function rate(own: number, before: IBeside | null, after: IBeside | null, ends: boolean): IBodyCurve.INode["rate"] {
  const terms = (list: readonly (readonly [control: number | null, weight: number])[]): IBodyCurve.INode["rate"] =>
    list.flatMap(([control, weight]) => control === null ? [] : [{ control, weight }]);
  if (before?.control === null || after?.control === null) return [];
  if (before && after) {
    const { seconds: gone } = before, { seconds: left } = after, both: number = gone + left;
    // What the slope to each side counts, together one.
    const share: number = left > gone ? Math.min(left, LONGER * gone) / both : 1 - Math.min(gone, LONGER * left) / both;
    const past: number = share / gone, coming: number = (1 - share) / left;
    return terms([[before.control, -past], [own, past - coming], [after.control, coming]]);
  }
  if (!ends) return [];
  if (before && before.control !== null) return terms([[before.control, -1 / before.seconds], [own, 1 / before.seconds]]);
  if (after && after.control !== null) return terms([[own, -1 / after.seconds], [after.control, 1 / after.seconds]]);
  return [];
}

/** Sum what a time takes of the values and the rates of some nodes. */
function gather(parts: readonly (readonly [node: IBodyCurve.INode, value: number, rate: number, valueOfRate: number, rateOfRate: number])[]): IBodyShare[] {
  const sums = new Map<number, { value: number; rate: number }>();
  const add = (control: number, value: number, rate: number): void => {
    const sum = sums.get(control);
    if (sum) {
      sum.value += value;
      sum.rate += rate;
    } else sums.set(control, { value, rate });
  };
  for (const [node, value, slope, valueOfRate, rateOfRate] of parts) {
    if (node.control !== null) add(node.control, value, slope);
    for (const { control, weight } of node.rate) add(control, weight * valueOfRate, weight * rateOfRate);
  }
  return [...sums].map(([control, sum]) => ({ control, ...sum }));
}

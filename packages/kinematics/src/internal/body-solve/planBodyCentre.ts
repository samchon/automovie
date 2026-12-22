import { AutoMovieGeometryBodySolveOperations as Solve } from "@automovie/geometry";
import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

import { BodyRow } from "./BodyRow";
import type { IBodyCentre } from "./IBodyCentre";
import type { IBodyCurve } from "./IBodyCurve";

/** The level coordinates of a shift. */
const LEVEL: number = 2;

/** Straight rows with what they are at no shift. */
interface IRows {
  readonly group: Solve.IConstrainedGroup;
  readonly base: Float64Array;
}

/**
 * Plan the least level shift of a mass centre over time that keeps its capture
 * point over the feet.
 *
 * Balance is a law of one point. The bounds are straight in the place of the
 * centre and in its rate, and the cost is a square, so the plan has one least,
 * and where the bounds contradict each other it says so. It sees what comes: the
 * centre starts before a quick reach asks for it, as in preview control. The
 * poses then follow the plan one by one, and none of them reads a rate.
 *
 * The shift is weighed over time as `s² + (pace s')²`, as the change of the body
 * is. Each key stands for the time around it, and two keys that follow each other
 * weigh the slope between them. Up to its ends that is the cost of the shift of
 * the capture point itself, which is `s + pace s'`.
 *
 * @param props.curve The curve of the change, whose sums give place and rate between its controls.
 * @param props.keyOf The key that a control belongs to, null for one that stays.
 * @param props.keys The number of keys that shift.
 * @param props.readings The instants whose bounds count.
 * @param props.pace The time constant of the body in seconds.
 * @param props.stride The metres in which a shift is weighed.
 * @param props.steps The Newton steps that it may take.
 * @returns For each key its shift in metres.
 */
export function planBodyCentre(props: {
  readonly curve: IBodyCurve;
  keyOf(control: number): number | null;
  readonly keys: number;
  readonly readings: readonly { readonly time: number; readonly left: boolean; readonly edges: readonly IBodyCentre.IEdge[] }[];
  readonly pace: number;
  readonly stride: number;
  readonly from: number;
  readonly to: number;
  readonly steps: number;
}): { readonly shifts: readonly Vector[]; readonly outcome: Solve.IConstrainedOutcome } {
  const { curve: { nodes, read }, keyOf, keys, readings, pace, stride, from, to } = props;
  const { atMost, preferred } = Solve.ConstrainedRow;
  const weights: Float64Array = new Float64Array(keys);
  const list: IRows[] = [];
  const keyAt = (node: IBodyCurve.INode | undefined): number | null => !node || node.control === null ? null : keyOf(node.control);
  function weigh(node: IBodyCurve.INode | undefined, seconds: number): void {
    const key: number | null = keyAt(node);
    if (key !== null) weights[key]! += seconds / pace;
  }

  weigh(nodes[0], (nodes[0]?.time ?? from) - from);
  weigh(nodes[nodes.length - 1], to - (nodes[nodes.length - 1]?.time ?? to));
  for (const [i, node] of nodes.entries()) {
    const next: IBodyCurve.INode | undefined = nodes[i + 1];
    if (!next || next.time === node.time) continue;
    const seconds: number = next.time - node.time;
    weigh(node, seconds / 2);
    weigh(next, seconds / 2);
    const terms = [[keyAt(next), 1], [keyAt(node), -1]].flatMap(([block, weight]) => block === null ? [] : [{ block: block!, weight: weight! }]);
    if (!terms.length) continue;
    const slope: number = Math.sqrt(pace / seconds);
    list.push({ base: new Float64Array(LEVEL), group: { kinds: new Uint8Array(LEVEL).fill(preferred), values: new Float64Array(LEVEL),
      slopes: Float64Array.of(slope, 0, 0, slope), parts: [{ size: LEVEL, terms }] } });
  }
  for (const { time, left, edges } of readings) {
    const shares = read(time, left).flatMap(({ control, value, rate }) => {
      const block: number | null = keyOf(control);
      return block === null ? [] : [{ block, value, rate }];
    });
    if (!edges.length || !shares.length) continue;
    const unit: number = BodyRow.metre * stride;
    list.push({ base: Float64Array.from(edges, ({ beyond }) => BodyRow.metre * beyond), group: {
      kinds: new Uint8Array(edges.length).fill(atMost), values: new Float64Array(edges.length),
      slopes: Float64Array.from(edges.flatMap(({ normal: { x, z }, seconds }) => [unit * x, unit * z, unit * seconds * x, unit * seconds * z])),
      parts: [{ size: LEVEL, terms: shares.map(({ block, value }) => ({ block, weight: value })) },
        { size: LEVEL, terms: shares.map(({ block, rate }) => ({ block, weight: rate })) }] } });
  }

  const outcome: Solve.IConstrainedOutcome = Solve.prepareConstrainedDescent({
    sizes: new Array<number>(keys).fill(LEVEL), weights: Array.from(weights), groups: list.map(({ group }) => group),
    read(point): void {
      for (const { base, group: { values, slopes, parts } } of list) {
        values.set(base);
        for (const [p, { terms }] of parts.entries()) for (const { block, weight } of terms)
          for (let r: number = 0; r < values.length; ++r) for (let i: number = 0; i < LEVEL; ++i)
            values[r]! += weight * slopes[(r * parts.length + p) * LEVEL + i]! * point[block * LEVEL + i]!;
      }
    },
    // The rows are straight.
    slope(): void {},
  })({ point: new Float64Array(LEVEL * keys) }, props.steps);
  return { outcome, shifts: Array.from({ length: keys }, (_, key) =>
    ({ x: stride * outcome.point[LEVEL * key]!, y: 0, z: stride * outcome.point[LEVEL * key + 1]! })) };
}

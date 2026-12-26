import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

import { limitMonotoneTangents } from "../motion-path/timing/limitMonotoneTangents";

const NONE: Vector = { x: 0, y: 0, z: 0 };

/** Times the slope of a piece up to which a rate at its end does not run beyond the other one. */
const MONOTONE: number = 3;

/**
 * Give each key of a run its rate, so that no piece runs beyond the keys at its ends.
 *
 * Between two pieces it is the mean of their slopes, limited as Fritsch and Carlson do. At both
 * ends of the run it may be given, by a flight or a push. Where such a rate would carry the piece
 * beyond its other key, one more key comes in at the time in which it is taken up.
 *
 * @param nodes The keys, at least two.
 * @param leaves The rate at the first one, or `null` where nothing gives it.
 * @param arrives The rate at the last one, or `null` where the run ends at rest.
 * @param timeOf Seconds in which a rate at one end is taken up.
 * @param placeAt The place at a second between two keys, for a rate at the end with that sign.
 */
export function easeMassKeys(
  nodes: readonly INode[],
  leaves: Vector | null,
  arrives: Vector | null,
  timeOf: (rate: Vector, node: INode, sign: 1 | -1) => number,
  placeAt: (second: number, node: INode, rate: Vector, sign: 1 | -1, chord: Vector) => Vector,
): readonly (INode & { readonly rate: Vector })[] {
  const keys: INode[] = [...nodes];
  const count: number = nodes.length;
  const [first, next]: readonly INode[] = nodes;
  const [ahead, last]: readonly INode[] = nodes.slice(count - 2);
  let begun: number = leaves && runsBeyond(leaves, first!, next!)
    ? timeOf(leaves, first!, 1)
    : 0;
  let ended: number = arrives && runsBeyond(arrives, ahead!, last!)
    ? timeOf(arrives, last!, -1)
    : 0;
  const opens: number = next!.second - first!.second;
  const isOne: boolean = count === 2 && begun > 0 && ended > 0 && begun + ended >= opens;
  if (isOne)
    [begun, ended] = [(opens * begun) / (begun + ended), (opens * ended) / (begun + ended)];
  // A shorter duration can still round onto an existing key when added
  // to the absolute time. Only strictly interior keys have two slopes.
  const opening: number = first!.second + begun;
  const closing: number = last!.second - ended;
  const added: INode[] = [];
  if (first!.second < opening && opening < next!.second)
    added.push(
      add(opening, first!, leaves!, 1, first!, next!),
    );
  if (ahead!.second < closing && closing < last!.second)
    added.push(
      add(closing, last!, arrives!, -1, ahead!, last!),
    );
  if ((isOne || opening === closing) && added.length === 2)
    added.splice(0, 2, {
      second: added[0]!.second,
      place: V.scale(V.add(added[0]!.place, added[1]!.place), 0.5),
    });
  keys.push(...added);
  keys.sort((a, b) => a.second - b.second);

  const times: readonly number[] = keys.map(({ second }) => second);
  const slopes: readonly Vector[] = keys.slice(1).map((key, index) =>
    slopeOf(keys[index]!, key),
  );
  const held: readonly boolean[] = slopes.map((slope) => V.length(slope) === 0);
  const given = (index: number): Vector | null => (index === 0
    ? leaves
    : index === keys.length - 1
      ? arrives
      : null);
  const rates: readonly Vector[] = keys.map((_, index) => {
    const known: Vector | null = given(index);
    const [before, after] = [slopes[index - 1], slopes[index]];
    if (known) return known;
    if (!before || !after || held[index - 1] || held[index]) return NONE;
    const [one, two]: readonly [number, number] = [times[index]! - times[index - 1]!, times[index + 1]! - times[index]!];
    return V.scale(
      V.addScaled(V.scale(before, two), after, one),
      1 / (one + two),
    );
  });
  const limited: readonly Vector[] = limitMonotoneTangents(
    times,
    keys.map(({ place }) => place),
    held,
    rates,
  );
  return keys.map((key, index) => ({
    ...key,
    rate: (given(index) ?? limited[index])!,
  }));

  function add(
    second: number,
    edge: INode,
    rate: Vector,
    sign: 1 | -1,
    from: INode,
    to: INode,
  ): INode {
    const share: number = (second - from.second) / (to.second - from.second);
    const chord: Vector = V.addScaled(V.scale(from.place, 1 - share), to.place, share);
    return { second, place: placeAt(second, edge, rate, sign, chord) };
  }
}

/** A key: where the mass is at a second, beside what carries it. */
interface INode {
  readonly second: number;
  readonly place: Vector;
}

function slopeOf(from: INode, to: INode): Vector {
  return V.scale(
    V.subtract(to.place, from.place),
    1 / (to.second - from.second),
  );
}

/** Whether a rate at one end carries a piece beyond its other end or beside its way. */
function runsBeyond(rate: Vector, from: INode, to: INode): boolean {
  if (V.length(rate) === 0) return false;
  const slope: Vector = slopeOf(from, to);
  const square: number = V.dot(slope, slope);
  if (square === 0) return true;
  const along: number = V.dot(rate, slope) / square;
  const aside: Vector = V.addScaled(rate, slope, -along);
  return along < 0 || along > MONOTONE || V.dot(aside, aside) > square;
}

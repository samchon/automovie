import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { limitMonotoneTangents } from "../motion-path/timing/limitMonotoneTangents";

const NONE: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

/**
 * Give each key of a run its rate, so that no piece runs beyond the keys at its ends.
 *
 * Between two pieces it is the mean of their slopes, limited as Fritsch and Carlson do. At both
 * ends of the run it may be given, by a flight or a push. Where such a rate would carry the piece
 * beyond its other key, one more key comes in at the time in which it is taken up.
 *
 * A key that the run only passes does not shorten that time. It is laid on the piece that goes on
 * over it, so a rate at rest is not taken up any faster because something changes soon after.
 *
 * @param given The keys, at least two.
 * @param leaves The rate at the first one, or `null` where nothing gives it.
 * @param arrives The rate at the last one, or `null` where the run ends at rest.
 * @param timeOf Seconds in which a rate at one end is taken up.
 * @param placeAt The place at a second between two keys, for a rate at the end with that sign.
 * @param swings Whether one cubic may take up the rates of both ends of a run together. It is asked where the
 *   time is too short to take up one after the other.
 * @param roundHeight Whether the run is a height. An upright return to a level rest must also meet its acceleration,
 *   and one cubic turns a rate against the way that is no faster than the way.
 */
export function easeMassKeys(
  given: readonly INode[],
  leaves: IAutoMovieVector3 | null,
  arrives: IAutoMovieVector3 | null,
  timeOf: (rate: IAutoMovieVector3, node: INode, sign: 1 | -1) => number,
  placeAt: (
    second: number,
    node: INode,
    rate: IAutoMovieVector3,
    sign: 1 | -1,
    chord: IAutoMovieVector3,
  ) => IAutoMovieVector3,
  swings: (from: IRatedNode, to: IRatedNode) => boolean = () => false,
  roundHeight: boolean = false,
): readonly IRatedNode[] {
  const nodes: readonly INode[] = leavePassed(given, leaves, arrives, timeOf, roundHeight);
  const eased: readonly IRatedNode[] = easeNodes(
    nodes,
    leaves,
    arrives,
    timeOf,
    placeAt,
    swings,
    roundHeight,
  );
  if (nodes.length === given.length) return eased;
  // The retained keys are a subsequence. Put each omitted key back on
  // the eased cubic, keeping a new take-up key if the times coincide.
  const joined: IRatedNode[] = [];
  let next: number = 0;
  for (const node of given) {
    while (next < eased.length && eased[next]!.second <= node.second)
      joined.push(eased[next++]!);
    if (eased[next - 1]!.second !== node.second)
      joined.push({ ...node, ...readBetween(eased[next - 1]!, eased[next]!, node.second) });
  }
  return joined;
}

/** Times the slope of a piece up to which a rate at its end does not run beyond the other one. */
const MONOTONE: number = 3;

/** The keys without those that the run only passes while it takes up a rate at one of its ends. */
function leavePassed(
  nodes: readonly INode[],
  leaves: IAutoMovieVector3 | null,
  arrives: IAutoMovieVector3 | null,
  timeOf: (rate: IAutoMovieVector3, node: INode, sign: 1 | -1) => number,
  upright: boolean,
): readonly INode[] {
  let [first, last]: [number, number] = [1, nodes.length - 1];
  if (!nodes.slice(1, -1).some(({ passes }) => passes)) return nodes;
  const [begin, end]: readonly [INode, INode] = [nodes[0]!, nodes[last]!];
  if (leaves && nodes[1]!.passes && runsBeyond(leaves, begin, nodes[1]!, upright)) {
    const until: number = begin.second + timeOf(leaves, begin, 1);
    while (first < last && nodes[first]!.passes && nodes[first]!.second < until)
      ++first;
  }
  if (
    arrives &&
    nodes[last -
    1]!.passes &&
    runsBeyond(arrives, nodes[last - 1]!, end, upright)
  ) {
    const from: number = end.second - timeOf(arrives, end, -1);
    while (
      first < last &&
      nodes[last -
      1]!.passes &&
      nodes[last -
      1]!.second > from
    )
      --last;
  }
  return [begin, ...nodes.slice(first, last), end];
}

/** The place and the rate on the cubic between two keys. */
function readBetween(
  from: IRatedNode,
  to: IRatedNode,
  second: number,
): Pick<IRatedNode, "place" | "rate"> {
  const length: number = to.second - from.second;
  const numbers: Float64Array = new Float64Array(12);
  for (const [axis, name] of (["x", "y", "z"] as const).entries())
    AutoMovieGeometryCubicPieceOperations.writeCubicPiece(numbers, 4 * axis, length, from.place[name], from.rate[name], to.place[name], to.rate[name]);
  const read = (law: typeof AutoMovieGeometryCubicPieceOperations.cubicValue): IAutoMovieVector3 => ({
    x: law(numbers, 0, second - from.second),
    y: law(numbers, 4, second - from.second),
    z: law(numbers, 8, second - from.second),
  });
  return { place: read(AutoMovieGeometryCubicPieceOperations.cubicValue), rate: read(AutoMovieGeometryCubicPieceOperations.cubicRate) };
}

function easeNodes(
  nodes: readonly INode[],
  leaves: IAutoMovieVector3 | null,
  arrives: IAutoMovieVector3 | null,
  timeOf: (rate: IAutoMovieVector3, node: INode, sign: 1 | -1) => number,
  placeAt: (
    second: number,
    node: INode,
    rate: IAutoMovieVector3,
    sign: 1 | -1,
    chord: IAutoMovieVector3,
  ) => IAutoMovieVector3,
  swings: (from: IRatedNode, to: IRatedNode) => boolean,
  roundHeight: boolean,
): readonly IRatedNode[] {
  const keys: INode[] = [...nodes];
  const count: number = nodes.length;
  const [first, next]: readonly INode[] = nodes;
  const [ahead, last]: readonly INode[] = nodes.slice(count - 2);
  let begun: number = leaves && runsBeyond(leaves, first!, next!, roundHeight)
    ? timeOf(leaves, first!, 1)
    : 0;
  let ended: number = arrives && runsBeyond(arrives, ahead!, last!, roundHeight)
    ? timeOf(arrives, last!, -1)
    : 0;
  const opens: number = next!.second - first!.second;
  const isOne: boolean = count === 2 &&
    begun > 0 &&
    ended > 0 &&
    begun + ended >= opens;
  if (isOne) {
    const both: readonly IRatedNode[] = [
      { ...first!, rate: leaves! },
      { ...last!, rate: arrives! },
    ];
    if (swings(both[0]!, both[1]!)) return both;
  }
  if (isOne)
    [begun, ended] = [(opens * begun) / (begun + ended), (opens * ended) / (begun + ended)];
  const added: INode[] = [
    ...(begun > 0 ? settle(first!, next!, leaves!, begun, 1) : []),
    ...(ended > 0 ? settle(last!, ahead!, arrives!, ended, -1) : []),
  ];
  if (added.length === 2 && (isOne || added[0]!.second === added[1]!.second))
    added.splice(0, 2, {
      second: added[0]!.second,
      place: AutoMovieGeometryVector3.scale(AutoMovieGeometryVector3.add(added[0]!.place, added[1]!.place), 0.5),
    });
  keys.push(...added);
  keys.sort((a, b) => a.second - b.second);

  const times: readonly number[] = keys.map(({ second }) => second);
  const slopes: readonly IAutoMovieVector3[] = keys.slice(1).map((key, index) =>
    slopeOf(keys[index]!, key),
  );
  const held: readonly boolean[] = slopes.map((slope) => AutoMovieGeometryVector3.length(slope) === 0);
  const given = (index: number): IAutoMovieVector3 | null => (index === 0
    ? leaves
    : index === keys.length - 1
      ? arrives
      : null);
  const rates: readonly IAutoMovieVector3[] = keys.map((_, index) => {
    const known: IAutoMovieVector3 | null = given(index);
    const [before, after] = [slopes[index - 1], slopes[index]];
    if (known) return known;
    if (!before || !after || held[index - 1] || held[index]) return NONE;
    const [one, two]: readonly [number, number] = [
      times[index]! - times[index - 1]!,
      times[index + 1]! - times[index]!,
    ];
    return AutoMovieGeometryVector3.scale(
      AutoMovieGeometryVector3.addScaled(AutoMovieGeometryVector3.scale(before, two), after, one),
      1 / (one + two),
    );
  });
  const limited: readonly IAutoMovieVector3[] = limitMonotoneTangents(
    times,
    keys.map(({ place }) => place),
    held,
    rates,
  );
  const rated: readonly IRatedNode[] = keys.map((key, index) => ({
    ...key,
    rate: (given(index) ?? limited[index])!,
  }));
  return roundHeight ? roundRest(rated, added) : rated;

  /**
   * The key at which a rate at one end is taken up, or none where that goes on to the next key.
   *
   * From rest to rest the way `D` to the next key asks for `6 D / t^2` over the time `t` that is left,
   * and the taking up of a rate `r` over `T` for `4 r / T`. Where the first is more, a key would only
   * throw the mass from one to the other.
   */
  function settle(
    edge: INode,
    other: INode,
    rate: IAutoMovieVector3,
    seconds: number,
    sign: 1 | -1,
  ): readonly INode[] {
    // A shorter duration can still round onto an existing key when added
    // to the absolute time. Only strictly interior keys have two slopes.
    const second: number = edge.second + sign * seconds;
    if (
      sign * (second -
      edge.second) <= 0 ||
      sign * (other.second -
      second) <= 0
    )
      return [];
    const [from, to]: readonly [INode, INode] = sign > 0
      ? [edge, other]
      : [other, edge];
    const share: number = (second - from.second) / (to.second - from.second);
    const chord: IAutoMovieVector3 = AutoMovieGeometryVector3.addScaled(
      AutoMovieGeometryVector3.scale(from.place, 1 - share),
      to.place,
      share,
    );
    const place: IAutoMovieVector3 = placeAt(second, edge, rate, sign, chord);
    const left: number = Math.abs(other.second - second);
    const isThrown: boolean = !isOne && left < seconds &&
      2 * AutoMovieGeometryVector3.length(rate) * left * left < 3 * AutoMovieGeometryVector3.distance(place, other.place) * seconds;
    return isThrown ? [] : [{ second, place }];
  }
}

/** A key: where the mass is at a second, beside what carries it. */
interface INode {
  readonly second: number;
  readonly place: IAutoMovieVector3;

  /** Whether the run may go beside this place, because nothing asks for it. Absent, not. */
  readonly passes?: boolean;
}

interface IRatedNode extends INode {
  readonly rate: IAutoMovieVector3;
}

function slopeOf(from: INode, to: INode): IAutoMovieVector3 {
  return AutoMovieGeometryVector3.scale(
    AutoMovieGeometryVector3.subtract(to.place, from.place),
    1 / (to.second - from.second),
  );
}

/**
 * Whether a rate at one end carries a piece beyond its other end or beside its way.
 *
 * An upright rate is taken up in a time that is proportional to it, and the way goes on from there at its mean
 * pace. So the less a rate goes against the way, the harder that turn would be, without a bound. One cubic turns
 * a rate against its way that is no faster than its mean pace within 6% of the way, and asks no more than
 * `(6 + 4) / 6` of what the same way from rest does.
 *
 * @param upright Whether the rate and the way are those of a height.
 */
function runsBeyond(rate: IAutoMovieVector3, from: INode, to: INode, upright: boolean): boolean {
  if (AutoMovieGeometryVector3.length(rate) === 0) return false;
  const slope: IAutoMovieVector3 = slopeOf(from, to);
  const square: number = AutoMovieGeometryVector3.dot(slope, slope);
  if (square === 0) return true;
  const along: number = AutoMovieGeometryVector3.dot(rate, slope) / square;
  const aside: IAutoMovieVector3 = AutoMovieGeometryVector3.addScaled(rate, slope, -along);
  return along < (upright ? -1 : 0) || along > MONOTONE || AutoMovieGeometryVector3.dot(aside, aside) > square;
}

/**
 * Return from an extremum to a level rest without changing the instant,
 * depth or acceleration of that extremum. Time runs backwards for a leave.
 *
 * A cubic leaving a height at speed v and returning at rest after T reaches
 * its lowest point at T/3, 4vT/27 below the height. Over the remaining 2T/3
 * take four equal intervals with linear accelerations 1, 5/6, -1/3, -1, 0
 * in units of 2v/T. Their integral in normalized time is zero and their
 * first moment is -1/6. Thus the mass rises by 4vT/27 and meets the rest at
 * zero speed and acceleration. The least acceleration remains -2v/T.
 */
function roundRest(
  nodes: readonly IRatedNode[],
  added: readonly INode[],
): readonly IRatedNode[] {
  if (!added.length || nodes.length < 3) return nodes;
  const rounded: IRatedNode[] = [];
  for (const [index, node] of nodes.entries()) {
    const first: boolean = index === 0;
    const last: boolean = index === nodes.length - 1;
    if (!last) rounded.push(node);
    if (!first && !last) continue;
    const sign: number = first ? 1 : -1;
    const join = nodes[index + sign]!;
    const beyond = nodes[index + 2 * sign]!;
    if (
      sign * node.rate.y < 0 && added.some(({ second }) => second === join.second) &&
      node.place.y === join.place.y && join.place.y === beyond.place.y &&
      join.rate.y === 0 && beyond.rate.y === 0
    ) {
      const time: number = join.second - node.second;
      const interior: IRatedNode[] = [];
      for (const [sixths, depth, speed] of [
        [2, 4 / 27, 0], [3, 79 / 648, 11 / 36], [4, 19 / 324, 7 / 18], [5, 1 / 108, 1 / 6],
      ] as const)
        interior.push({
          second: node.second + time * (sixths / 6),
          place: { ...node.place, y: node.place.y + node.rate.y * time * depth },
          rate: { ...NONE, y: -node.rate.y * speed },
        });
      if (!first) interior.reverse();
      if (interior.every(({ second }, i) =>
        (interior[i - 1]?.second ?? rounded.at(-1)!.second) < second &&
        second < (first ? join : node).second))
        rounded.push(...interior);
    }
    if (last) rounded.push(node);
  }
  return rounded;
}

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import type { ILoftPlace } from "./ILoftPlace";
import type { ILoftSkinNet } from "./ILoftSkinNet";
import { findLoftInterval } from "./findLoftInterval";

/**
 * Place the crossings of a rim on the rim that the parts have now.
 *
 * Where a limb comes to lie almost along its trunk, the rim becomes a long and narrow
 * loop. Then lines beside each other come out far apart, so each crossing on its own line would
 * tear the net. The rim is thus measured first, and the crossings go to the same shares of
 * its way as before. A closed rim has no start, and is turned until the crossings go round
 * the part neither way on average. The ends of an open one stay on their lines.
 *
 * @param lines Line of each crossing, and where the skins meet there if that is known already.
 * @param leave Find where the skins meet on a line, or null where they do not, from a cell of the other part near it.
 * @param far Longest way between two lines that are looked at.
 * @returns The rim now, with its places in the order of the crossings, or null where a line does not come out, for then the rim does not go round.
 */
export function stretchLoftRim({ rim: { ways, closed }, lines, leave, far, same }: {
  readonly rim: Pick<ILoftSkinNet.IRim, "ways" | "closed">;
  readonly lines: readonly (Omit<ILine, "met"> & { readonly cell: number; readonly met: IMeeting | null })[];
  readonly leave: (
    along: number,
    turn: number,
    cell: number,
    holds?: readonly [number, number],
  ) => IMeeting | null;
  readonly far: number;
  readonly same?: (met: IMeeting, i: number) => boolean;
}): {
  readonly still: boolean;
  /** Orientation of a closed rim that goes around the emerging part once. */
  readonly winding: number;
  readonly places: readonly IMeeting[];
  /** The meetings beside a way along the rim before, and the share from the one to the other. */
  readonly at: (
    way: number,
  ) => { readonly low: IMeeting; readonly high: IMeeting; readonly share: number };
  /** How many times as long the rim is now. */
  readonly stretch: number;
} | null {
  const known: ILine[] = [];
  for (const { along, turn, cell, holds, met: given } of lines) {
    const last: ILine | undefined = known.at(-1);
    const met: IMeeting | null = given ?? leave(along, turn, cell, holds);
    if (!met) return null;
    known.push({
      along,
      met,
      holds,
      turn: last
        ? last.turn + (turn - last.turn) - Math.round(turn - last.turn)
        : turn,
    });
  }
  // Resampling a bend adds length to its chord even when neither skin moved.
  // In that case keep the original lines and the offsets of their neighbours.
  const still = same !== undefined && known.every(({ met }, i) => same(met, i));
  if (closed) {
    const [first, last] = [known[0]!, known.at(-1)!];
    known.push({
      ...first,
      turn: last.turn + (first.turn - last.turn) - Math.round(first.turn - last.turn),
    });
  }

  /** The lines that are looked at, and the way along the rim to each. */
  const looked: ILine[] = [known[0]!];
  const reached: number[] = [0];
  const visit = (to: ILine, depth: number): void => {
    const from: ILine = looked.at(-1)!;
    const way: number = apart(from.met, to.met);
    if (way > far && depth < DEPTH) {
      const turn: number = (from.turn + to.turn) / 2;
      const holds = sharesBetween(from, to, 0.5);
      const met: IMeeting | null = leave(
        to.along,
        turn,
        to.met.places[1].cell,
        holds,
      );
      if (met) {
        visit({ along: to.along, turn, met, holds }, depth + 1);
        visit(to, depth + 1);
        return;
      }
    }
    looked.push(to);
    reached.push(reached.at(-1)! + way);
  };
  if (still) {
    for (let i = 1; i < known.length; ++i) {
      looked.push(known[i]!);
      reached.push(ways[i]!);
    }
  } else for (const line of known.slice(1)) visit(line, 0);

  const whole: number = reached.at(-1)!;
  const round: number = known.at(-1)!.turn - known[0]!.turn;
  /** The line at a way along the rim, between two that are looked at. */
  const lineAt = (
    way: number,
  ): { readonly after: number; readonly share: number; readonly turn: number } => {
    const times: number = closed && whole > 0 ? Math.floor(way / whole) : 0;
    const rest: number = way - times * whole;
    let [low, high]: [number, number] = [0, looked.length - 1];
    while (high - low > 1) {
      const middle: number = (low + high) >> 1;
      if (reached[middle]! <= rest) low = middle;
      else high = middle;
    }
    const gap: number = reached[high]! - reached[low]!;
    const share: number = gap > 0
      ? Math.min(1, Math.max(0, (rest - reached[low]!) / gap))
      : 0;
    return {
      after: low,
      share,
      turn: looked[low]!.turn + share * (looked[high]!.turn - looked[low]!.turn) + times * round,
    };
  };
  const stretch: number = whole / (ways[ways.length - 1]! || 1);
  let start: number = 0;
  if (closed && !still) {
    const turned = (from: number): number => Math.sign(round) *
      lines.reduce((sum, _, i) => sum + lineAt(from + stretch * ways[i]!).turn - known[i]!.turn, 0);
    let [low, high]: [number, number] = [-whole / 2, whole / 2];
    if (turned(0) === 0) [low, high] = [0, 0];
    for (let halving: number = 0; halving < HALVINGS && low < high; ++halving) {
      const middle: number = (low + high) / 2;
      if (turned(middle) < 0) low = middle;
      else high = middle;
    }
    start = (low + high) / 2;
  }
  /** The two lines that are looked at beside a way along the rim before. */
  const beside = (
    way: number,
  ): { readonly low: ILine; readonly high: ILine; readonly share: number; readonly turn: number } => {
    const { after, share, turn } = lineAt(start + stretch * way);
    return {
      low: looked[after]!,
      high: looked[Math.min(after + 1, looked.length - 1)]!,
      share,
      turn,
    };
  };
  const places = still ? lines.map((_, i) => known[i]!.met) : ways.slice(0, lines.length).map(
    (way) => {
      const { low, high, share, turn } = beside(way);
      const closer: ILine = share < 0.5 ? low : high;
      return share < SAME || share > 1 - SAME ? closer.met
        : (leave(closer.along, turn, closer.met.places[1].cell, sharesBetween(low, high, share)) ?? closer.met);
    },
  );
  // The line through a crossing meets the actual curved rim. Its chord only
  // locates the line. Include that meeting in the path followed by both skins,
  // keeping the intermediate samples that describe bends between crossings.
  const ends = Float64Array.from(ways);
  const span = ends[ends.length - 1]!;
  return {
    still, stretch, places,
    winding: closed && Math.abs(Math.round(round)) === 1 ? Math.sign(round) : 0,
    at: (way) => {
      if (span === 0 || whole === 0)
        return { low: places[0]!, high: places[0]!, share: 0 };
      const source = closed && span > 0
        ? way - span * Math.floor(way / span)
        : Math.min(span, Math.max(0, way));
      const i = findLoftInterval(ends, source);
      const { after, share } = lineAt(start + stretch * source);
      const gap = reached[after + 1]! - reached[after]!;
      const back = (source - ends[i]!) * stretch;
      const forth = (ends[i + 1]! - source) * stretch;
      const before = share * gap;
      const beyond = (1 - share) * gap;
      const left = Math.min(back, before);
      const right = Math.min(forth, beyond);
      return {
        low: back <= before ? places[i]! : looked[after]!.met,
        high: forth <= beyond ? places[(i + 1) % places.length]! : looked[after + 1]!.met,
        share: left / (left + right || 1),
      };
    },
  };
}

/** Most halvings between two lines. ESTIMATE: a sixty-fourth of their gap, where the rest is a jump of the rim and no slope. */
const DEPTH: number = 6;

/** Halvings that find the start of a closed rim. ESTIMATE: far finer than a place is told. */
const HALVINGS: number = 40;

/** Share between two lines below which a place is on one of them. It is far above rounding. */
const SAME: number = 1e-6;

/** Where the skins meet on a line along the part, with the place on it and on the other part. */
interface IMeeting {
  readonly at: readonly [number, number, number];
  readonly places: readonly [ILoftPlace, ILoftPlace];
}

/** A line along the part, with its turn counted on from the line before, and the way along the rim to it. */
interface ILine {
  readonly holds?: readonly [number, number] | undefined;
  readonly along: number;
  readonly turn: number;
  readonly met: IMeeting;
}

/** Sample both material shares at the same fraction as the turn, also across the closing line. */
function sharesBetween(
  { holds: a }: ILine,
  { holds: b }: ILine,
  t: number,
): ILine["holds"] {
  if (!a && !b) return undefined;
  const mix = (i: number) => (a?.[i] ?? 1) * (1 - t) + (b?.[i] ?? 1) * t;
  return [mix(0), mix(1)];
}

const apart = (
  { at: [a, b, c] }: IMeeting,
  { at: [x, y, z] }: IMeeting,
): number => hypotBinary64(a - x, b - y, c - z);

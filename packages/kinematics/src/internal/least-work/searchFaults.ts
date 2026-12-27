import { AutoMovieGeometryCubicPieceOperations as Cubic } from "@automovie/geometry";
import type { AutoMovieCompilerSide } from "@automovie/interface";

import { seenSeconds } from "../motion-measuring/seenSeconds";
import type { IFault } from "./IFault";
import type { IFaults } from "./IFaults";
import type { IMovementPart } from "./IMovementPart";
import type { IPartFaults } from "./IPartFaults";
import type { ISampled } from "./ISampled";
import type { ISampledRow } from "./ISampledRow";
import type { KeptPart } from "./KeptPart";
import { fillCells } from "./fillCells";
import { heldSlip } from "./heldSlip";
import { joinFaults } from "./joinFaults";
import { testParts } from "./testParts";

/**
 * Find where something that is asked does not hold.
 *
 * It is read at both ends of each part, in the middle and at every step of the pictures between
 * them. Check a possible excursion of a held place between two readings on the motion itself.
 * Where a time tolerance is stated, narrow each change of verdict to that time.
 * A fault reaches from the last reading that holds before it to the first one behind it.
 * A narrow excursion that misses all these readings can still escape the search.
 *
 * Where something is missing the search goes on with the next part, and what was found is
 * kept.
 */
export function searchFaults({ parts, side, read, time, held, within, kept = () => null }: ISearch): IFaults {
  const searched: readonly IPartFaults[] = testParts(parts, kept, searchPart);
  const faults: IFault[] = searched.flatMap((one: IPartFaults): readonly IFault[] => one.faults);
  if (held && faults.length === 0) {
    const positions: readonly ISampled[] = searched.flatMap((one: IPartFaults): readonly ISampled[] => one.positions ?? []);
    const slip: ISampled | null = positions.length > 1 ? heldSlip(positions) : null;
    if (slip !== null) faults.push(...gatherFaults([slip]));
  }
  return {
    faults: joinFaults(faults),
    missing: searched.find((one: IPartFaults): boolean => one.missing !== null)?.missing ?? null,
    parts: searched,
  };

  function searchPart(part: IMovementPart): Omit<IPartFaults, "start" | "end"> {
    let missing: string | null = null;
    const { start, end, still } = part;
    const samples: ISampled[] = [];
    const add = (found: ISampled): void => {
      const previous: ISampled | undefined = samples.at(-1);
      if (!still && time !== undefined && previous !== undefined &&
          (previous.weight > 1) !== (found.weight > 1)) {
        const { between, lacks } = narrowChange(previous, found, time, (second) => read(second, "right"));
        missing ??= lacks;
        samples.push(...between);
      }
      samples.push(found);
    };
    const first = !still && !held && within ? read(start, "right") : undefined;
    if (first && typeof first !== "string" && first.weight <= 1 && within!(part, first))
      return { faults: [], missing: null };
    for (const second of still ? new Set([start, end]) : seenSeconds(part, [])) {
      const found: ISampled | string = second === start && first !== undefined ? first : read(
        second,
        start === end ? side : second < end ? "right" : "left",
      );
      if (typeof found === "string") {
        missing ??= found;
        break;
      }
      const last: ISampled | undefined = samples.at(-1);
      if (held && !still && last !== undefined && last.weight <= 1 && found.weight <= 1) {
        const peak: number | null = peakBetween(last, found);
        if (peak !== null) {
          const at: ISampled | string = read(peak, "right");
          if (typeof at === "string") missing ??= at;
          else add(at);
        }
      }
      add(found);
      if (found.rows.length === 0) break;
    }
    const own: readonly IFault[] = gatherFaults(samples);
    return { faults: own, missing, ...(held && own.length === 0 ? { positions: samples } : {}) };
  }
}

/**
 * Read between two verdicts that differ until two readings enclose the change within a time.
 *
 * The border is where the weight is 1. Two readings that far apart around the crossing of the line
 * between both weights enclose it where the weight runs smoothly. A weight that jumps tells nothing of
 * the place, so after two aims that each leave more than half of the span it is halved.
 *
 * @returns The readings between both, rising, and what was missing at the last one, if anything.
 */
function narrowChange(
  previous: ISampled,
  found: ISampled,
  time: number,
  read: (second: number) => ISampled | string,
): { readonly between: readonly ISampled[]; readonly lacks: string | null } {
  let left: ISampled = previous;
  let right: ISampled = found;
  let lacks: string | null = null;
  const between: ISampled[] = [];
  /** Move the end of the span that has the verdict of this second. */
  const look = (second: number): boolean => {
    if (second <= left.second || second >= right.second) return false;
    const at: ISampled | string = read(second);
    if (typeof at === "string") {
      lacks = at;
      return false;
    }
    between.push(at);
    if ((at.weight > 1) === (left.weight > 1)) left = at;
    else right = at;
    return true;
  };
  let missed: number = 0;
  while (right.second - left.second > time) {
    const span: number = right.second - left.second;
    if (missed === 2) {
      if (!look((left.second + right.second) / 2)) break;
      continue;
    }
    const before: number = left.second + (span * (1 - left.weight)) / (right.weight - left.weight) - time / 2;
    if (before > left.second && !look(before)) break;
    // A reading that is behind the border already is where the next aim starts from.
    if (right.second !== before) {
      const behind: number = left.second + time;
      if (!look(behind) || right.second === behind) break;
    }
    if (right.second - left.second > span / 2) ++missed;
  }
  return { between: between.sort((a, b) => a.second - b.second), lacks };
}

/**
 * Estimate where a held place may leave its tolerance between two samples.
 *
 * For the cubic through their relative positions and rates, the inner Bezier controls lie
 * one third of the interval along each inward tangent. A ball containing all four controls
 * contains the cubic. Otherwise probe the largest excursion along a coordinate. The frames
 * may rotate, so only a read of the actual movement can give a fault.
 */
function peakBetween(a: ISampled, b: ISampled): number | null {
  const span: number = b.second - a.second;
  let first: number = 0;
  let last: number = 0;
  let largest: number = 0;
  let axis: number = -1;
  for (let index: number = 0; index < a.rows.length; ++index) {
    const from: ISampledRow = a.rows[index]!;
    const to: ISampledRow | undefined = b.rows[index];
    if (
      from.unit !== "m" || (from.part !== "x" && from.part !== "y" && from.part !== "z") ||
      to === undefined || to.part !== from.part || from.change === null || to.change === null ||
      from.least !== from.most || to.least !== to.most || from.tolerance !== to.tolerance
    ) continue;
    const x: number = (from.value - from.least) / from.tolerance;
    const y: number = (to.value - to.least) / to.tolerance;
    const dx: number = span * (from.change - from.leastRate) / from.tolerance;
    const dy: number = span * (to.change - to.leastRate) / to.tolerance;
    const p: number = x + dx / 3;
    const q: number = y - dy / 3;
    first += p * p;
    last += q * q;
    const size: number = Math.max(Math.abs(p), Math.abs(q));
    if (size <= largest) continue;
    largest = size;
    axis = index;
  }
  if ((first <= 1 && last <= 1) || axis === -1) return null;
  const from: ISampledRow = a.rows[axis]!;
  const to: ISampledRow = b.rows[axis]!;
  const coefficients: Float64Array = new Float64Array(4);
  Cubic.writeCubicPiece(
    coefficients, 0, 1, from.value - from.least, span * (from.change! - from.leastRate),
    to.value - to.least, span * (to.change! - to.leastRate),
  );
  const range = Cubic.cubicRange(coefficients, 0, 0, 1);
  const share: number = range.greatest > -range.least ? range.greatestAt : range.leastAt;
  const peak: number = a.second + span * share;
  return peak > a.second && peak < b.second ? peak : null;
}

/** Make one fault of all readings that follow each other and do not hold. */
function gatherFaults(samples: readonly ISampled[]): readonly IFault[] {
  const faults: IFault[] = [];
  for (let index: number = 0; index < samples.length; ++index) {
    if (samples[index]!.weight <= 1) continue;
    const from: number = Math.max(index - 1, 0);
    while (index < samples.length && samples[index]!.weight > 1) ++index;
    const run: readonly ISampled[] = samples.slice(from, index + 1);
    const { remains, second, weight, worst } = run.reduce((a, b) =>
      b.weight > a.weight ? b : a,
    );
    const interval = { start: run[0]!.second, end: run.at(-1)!.second };
    let at: number = 0;
    faults.push({
      interval,
      worst: second,
      remains: { value: remains, unit: worst!.unit },
      weight,
      // A cell has the greatest miss at its borders and between them.
      cells: fillCells(interval, (begin, end): number => {
        while (at + 1 < run.length && run[at + 1]!.second <= begin) ++at;
        let most: number = 0;
        for (let one: number = at; one < run.length && (one === at || run[one]!.second <= end); ++one)
          most = Math.max(most, run[one]!.weight);
        return most;
      }),
    });
  }
  return faults;
}

/** What is searched. */
interface ISearch {
  /** The parts of the time, rising. One second alone is only read. */
  readonly parts: readonly IMovementPart[];

  /** A held contact also limits how far its position can drift. */
  readonly held?: boolean;

  /** Whether the first reading and the curves prove the whole part. */
  readonly within?: (part: IMovementPart, first: ISampled) => boolean;

  /** Gives the parts that stand from the last look. Absent, all are read. */
  readonly kept?: KeptPart;

  /** Side from which one second alone is read. */
  readonly side: AutoMovieCompilerSide;

  /** Greatest separation of the readings bracketing a changed verdict, seconds. */
  readonly time?: number;

  /** Read what is asked at a second, or say what is missing. */
  readonly read: (
    second: number,
    side: AutoMovieCompilerSide,
  ) => ISampled | string;
}

import { AutoMovieGeometryExactPolynomialsOperations } from "@automovie/geometry";
import type { AutoMovieCompilerSide, IAutoMovieMotionInterval } from "@automovie/interface";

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
 *
 * A proof of an interval is asked first, and what it covers needs no reading. The rest is read as above. A proof
 * between two readings is asked behind them. Where neither covers the time between two readings that hold, it is halved
 * further, down to `finest` and with at most as many readings again. A narrow excursion that misses all readings can
 * still escape the search. Retain those passing gaps for each non-rolling relation, and with `retains` those that
 * `within` left open.
 *
 * Where something is missing the search goes on with the next part, and what was found is
 * kept.
 */
export function searchFaults(
  { parts, side, read, time, held, within, retains = false, between, finest = Infinity, kept = () => null }: ISearch,
): IFaults {
  const searched: readonly IPartFaults[] = testParts(parts, kept, searchPart);
  const faults: IFault[] = searched.flatMap(
    (one: IPartFaults): readonly IFault[] => one.faults,
  );
  if (held && faults.length === 0) {
    const positions: readonly ISampled[] = searched.flatMap(
      (one: IPartFaults): readonly ISampled[] => one.positions ?? [],
    );
    const slip: ISampled | null = positions.length > 1
      ? heldSlip(positions)
      : null;
    if (slip !== null) faults.push(...gatherFaults([slip]));
  }
  return {
    // As inside gatherFaults, a run ends at a passing reading. Its
    // strongest row can change axis or direction at the cut.
    faults: joinFaults(faults, undefined, "sampled"),
    missing: searched.find((one: IPartFaults): boolean => one.missing !== null)?.missing ?? null,
    parts: searched,
  };

  function searchPart(part: IMovementPart): Omit<IPartFaults, "start" | "end"> {
    let missing: string | null = null;
    const { start, end, still } = part;
    const samples: ISampled[] = [];
    let open: Set<ISampled> | undefined;
    let supported = true;
    // Splitting replaces a gap by its left half at the same start and a
    // right half at a new start. Only unsettled starts need storage.
    const stop = (from: ISampled, to: ISampled): boolean => {
      const proved = supported ? between!(from, to, part) : null;
      if (proved === null) supported = false;
      if (proved) open?.delete(from);
      else (open ??= new Set()).add(from);
      return proved !== false;
    };
    const add = (found: ISampled): void => {
      const previous: ISampled | undefined = samples.at(-1);
      if (!still && time !== undefined && previous !== undefined &&
          (previous.weight > 1) !== (found.weight > 1)) {
        const { between: narrowed, lacks } = narrowChange(
          previous,
          found,
          time,
          (second) => read(second, "right"),
        );
        missing ??= lacks;
        // Narrowing can create passing gaps on either side of a miss.
        // Test their bounds with the readings already in hand.
        if (held && between && narrowed.length) {
          let from = previous;
          for (const to of [...narrowed, found]) {
            if (from.weight <= 1 && to.weight <= 1) stop(from, to);
            from = to;
          }
        }
        samples.push(...narrowed);
      }
      samples.push(found);
    };
    if (start < end && !still && !held && within) {
      const left: Set<ISampled> = new Set();
      const opened: IOpenedPart = openPart(part, within, finest, read, left);
      opened.samples.forEach(add);
      const unproved = retains && !part.fitted && left.size > 0 ? passingGaps(samples, left) : [];
      return {
        faults: gatherFaults(samples),
        missing: missing ?? opened.missing,
        ...(unproved.length > 0 && { unproved }),
      };
    }
    const looks: ISampled[] = [];
    let lost: string | null = null;
    for (const second of still
      ? new Set([start, end])
      : seenSeconds(part, [])) {
      const found: ISampled | string = read(second, start === end ? side : second < end ? "right" : "left");
      if (typeof found === "string") {
        lost ??= found;
        break;
      }
      const last: ISampled | undefined = looks.at(-1);
      if (
        held &&
        !still &&
        last !== undefined &&
        last.weight <= 1 &&
        found.weight <= 1
      ) {
        for (const peak of heldPeaks(last, found)) {
          const at: ISampled | string = read(peak, "right");
          if (typeof at === "string") lost ??= at;
          else looks.push(at);
        }
      }
      looks.push(found);
      // Slip starts at zero and a kept direction has no row at its own
      // moment. Either can be the only constraint on the rest of a hold.
      if (!held && found.rows.length === 0) break;
    }
    const closed: IOpenedPart = held && !still && between
      ? closeGaps(looks, stop, finest, read)
      : { samples: looks, missing: null };
    closed.samples.forEach(add);
    missing ??= lost ?? closed.missing;
    const own: readonly IFault[] = gatherFaults(samples);
    const unproved = open?.size ? passingGaps(samples, open) : undefined;
    return {
      faults: own,
      missing,
      ...(unproved?.length ? { unproved } : {}),
      ...(held && own.length === 0 ? { positions: samples } : {}),
    };
  }
}

/**
 * Read a moving part where nothing proves it.
 *
 * Its begin is read first, since where that misses nothing has to be proved. A proof is asked for the whole part, then
 * for as many of the ordinary steps as it covers: half of them after a failure and twice as many after a success. Both
 * ends of a step without a proof are read, so a reading that misses always has the ones beside it.
 *
 * @param left Gets the reading at the begin of each gap between two that hold which no proof covers.
 * @returns The readings, rising, and what was missing at the last one, if anything.
 */
function openPart(
  part: IMovementPart,
  within: NonNullable<ISearch["within"]>,
  finest: number,
  read: ISearch["read"],
  left: Set<ISampled>,
): IOpenedPart {
  const seconds: readonly number[] = seenSeconds(part, []);
  const last: number = seconds.length - 1;
  const samples: Map<number, ISampled> = new Map();
  let missing: string | null = null;
  const look = (second: number): ISampled | null => {
    const known: ISampled | undefined = samples.get(second);
    if (known) return known;
    const found: ISampled | string = read(second, second < part.end ? "right" : "left");
    if (typeof found === "string") {
      missing = found;
      return null;
    }
    samples.set(second, found);
    return found;
  };
  const answer = (): IOpenedPart => ({
    samples: [...samples.values()].sort((a, b) => a.second - b.second),
    missing,
  });

  const first: ISampled | null = look(part.start);
  if (!first) return answer();
  let proves: boolean = first.weight <= 1;
  const isProved = (start: number, end: number): boolean => {
    // Nothing proves a time that begins with a miss.
    if (!proves || (samples.get(start)?.weight ?? 0) > 1) return false;
    const found: boolean | null = within({ start, end }, first);
    if (found === null) proves = false;
    return found === true;
  };
  const open: (readonly [ISampled, ISampled])[] = [];
  let size: number = last;
  for (let index: number = 0; index < last;) {
    const past: number = Math.min(index + size, last);
    if (isProved(seconds[index]!, seconds[past]!)) {
      index = past;
      size *= 2;
      continue;
    }
    if (proves && past - index > 1) {
      size = Math.ceil((past - index) / 2);
      continue;
    }
    size = 1;
    const from: ISampled | null = look(seconds[index]!);
    const to: ISampled | null = from && look(seconds[++index]!);
    if (!from || !to) return answer();
    if (from.weight > 1 || to.weight > 1) continue;
    left.add(from);
    if (proves) open.push([from, to]);
  }

  // Without a proof more readings would only be other samples. A gap is replaced by its left half at the
  // same reading and a right half at a new one.
  halveGaps(open, seconds.length, finest, look, (from, to) => {
    const proved: boolean = isProved(from.second, to.second);
    if (proved) left.delete(from);
    else left.add(from);
    return proved;
  });
  return answer();
}

/**
 * Read a held part further where nothing proves the time between two of its readings that hold.
 *
 * @returns All readings, rising, and what was missing at the last new one, if anything.
 */
function closeGaps(
  looks: readonly ISampled[],
  stop: (from: ISampled, to: ISampled) => boolean,
  finest: number,
  read: ISearch["read"],
): IOpenedPart {
  const more: ISampled[] = [];
  let missing: string | null = null;
  const open: (readonly [ISampled, ISampled])[] = [];
  for (let index: number = 1; index < looks.length; ++index) {
    const [from, to]: readonly [ISampled, ISampled] = [looks[index - 1]!, looks[index]!];
    if (from.weight <= 1 && to.weight <= 1 && !stop(from, to)) open.push([from, to]);
  }
  halveGaps(open, looks.length, finest, (second) => {
    const found: ISampled | string = read(second, "right");
    if (typeof found === "string") {
      missing = found;
      return null;
    }
    more.push(found);
    return found;
  }, stop);
  return {
    samples: more.length === 0 ? looks : [...looks, ...more].sort((a, b) => a.second - b.second),
    missing,
  };
}

/** A failing midpoint can replace an open gap. Keep only adjacent passing readings. */
function passingGaps(samples: readonly ISampled[], open: ReadonlySet<ISampled>): IAutoMovieMotionInterval[] {
  const gaps: { start: number; end: number }[] = [];
  for (let i = 1; i < samples.length; ++i) {
    const from = samples[i - 1]!;
    const to = samples[i]!;
    if (from.weight > 1 || to.weight > 1 || !open.has(from) || from.second >= to.second) continue;
    const last = gaps.at(-1);
    if (last?.end === from.second) last.end = to.second;
    else gaps.push({ start: from.second, end: to.second });
  }
  return gaps;
}

/**
 * Halve the times between two readings that hold until each has a proof, a miss or `finest` seconds.
 *
 * All of them are halved once before one is halved again. It ends where a reading is missing.
 *
 * @param left Greatest number of readings.
 */
function halveGaps(
  open: readonly (readonly [ISampled, ISampled])[],
  left: number,
  finest: number,
  look: (second: number) => ISampled | null,
  isProved: (from: ISampled, to: ISampled) => boolean,
): void {
  while (open.length > 0 && left > 0) {
    const next: (readonly [ISampled, ISampled])[] = [];
    for (const [from, to] of open) {
      const middle: number = from.second + (to.second - from.second) / 2;
      if (to.second - from.second <= finest || middle <= from.second || middle >= to.second) continue;
      if (left-- <= 0) break;
      const between: ISampled | null = look(middle);
      if (!between) return;
      if (between.weight > 1) continue;
      for (const half of [[from, between], [between, to]] as const)
        if (!isProved(half[0], half[1])) next.push(half);
    }
    open = next;
  }
}

/** What was read of a part, and what was missing there. */
interface IOpenedPart {
  readonly samples: readonly ISampled[];
  readonly missing: string | null;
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
    const before: number = left.second + (span *
      (1 -
      left.weight)) / (right.weight -
      left.weight) -
      time / 2;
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
 * Locate possible peaks of the distance from a held place. The two inside
 * Bezier controls and the two ends bound the whole Hermite interpolant.
 * Only the movement itself can confirm a miss, since its frames may turn.
 */
function heldPeaks(a: ISampled, b: ISampled): readonly number[] {
  const span: number = b.second - a.second;
  let first: number = 0;
  let last: number = 0;
  // First bound the controls. Only an inconclusive bound needs a polynomial.
  let slope: number[] | undefined;
  for (let pass: number = 0; pass < 2; ++pass) {
    for (let index: number = 0; index < a.rows.length; ++index) {
      const from: ISampledRow = a.rows[index]!;
      const to: ISampledRow | undefined = b.rows[index];
      if (
        from.unit !== "m" || (from.part !== "x" &&
          from.part !== "y" &&
          from.part !== "z") ||
        to === undefined || to.unit !== "m" || to.part !== from.part || to.pair !== from.pair ||
        from.change === null || to.change === null ||
        from.least !== from.most || to.least !== to.most || from.tolerance !== to.tolerance
      ) continue;
      const x: number = (from.value - from.least) / from.tolerance;
      const y: number = (to.value - to.least) / to.tolerance;
      const dx: number = span * (from.change - from.leastRate) / from.tolerance;
      const dy: number = span * (to.change - to.leastRate) / to.tolerance;
      if (slope === undefined) {
        const p: number = x + dx / 3;
        const q: number = y - dy / 3;
        first += p * p;
        last += q * q;
        continue;
      }
      // For each component f = x + dx u + r u² + s u³ add f f' to half the squared distance's derivative.
      const r: number = 3 * (y - x) - 2 * dx - dy;
      const s: number = 2 * (x - y) + dx + dy;
      slope[0] = slope[0]! + x * dx;
      slope[1] = slope[1]! + 2 * x * r + dx * dx;
      slope[2] = slope[2]! + 3 * (x * s + dx * r);
      slope[3] = slope[3]! + 4 * dx * s + 2 * r * r;
      slope[4] = slope[4]! + 5 * r * s;
      slope[5] = slope[5]! + 3 * s * s;
    }
    if (first <= 1 && last <= 1) return NO_PEAKS;
    slope ??= [0, 0, 0, 0, 0, 0];
  }
  const coefficients: readonly number[] = slope!;
  const roots: readonly number[] = AutoMovieGeometryExactPolynomialsOperations.rootsViewPolynomial(
    coefficients,
  );
  const rate = (u: number): number => {
    let value: number = 0;
    for (let i = coefficients.length -
      1; i >= 0; --i)
      value = value * u + coefficients[i]!;
    return value;
  };
  const peaks: number[] = [];
  for (const [index, root] of roots.entries()) {
    const before: number = ((roots[index - 1] ?? 0) + root) / 2;
    const after: number = (root + (roots[index + 1] ?? 1)) / 2;
    const second: number = a.second + span * root;
    if (
      rate(before) > 0 &&
      rate(after) < 0 &&
      second > (peaks.at(-1) ??
      a.second) &&
      second < b.second
    )
      peaks.push(second);
  }
  return peaks;
}

const NO_PEAKS: readonly number[] = Object.freeze([]);

/** Make one fault of all readings that follow each other and do not hold. */
function gatherFaults(samples: readonly ISampled[]): readonly IFault[] {
  const faults: IFault[] = [];
  for (let index: number = 0; index < samples.length; ++index) {
    if (samples[index]!.weight <= 1) continue;
    const from: number = Math.max(index - 1, 0);
    while (index < samples.length && samples[index]!.weight > 1) ++index;
    const run: readonly ISampled[] = samples.slice(from, index + 1);
    const { remains, second, weight, worst, reserve } = run.reduce((a, b) =>
      b.weight > a.weight ? b : a,
    );
    const interval = { start: run[0]!.second, end: run.at(-1)!.second };
    let at: number = 0;
    faults.push({
      interval,
      worst: second,
      remains: { value: remains, unit: worst!.unit, ...(reserve && { reserve }) },
      weight,
      // A cell has the greatest miss at its borders and between them.
      cells: fillCells(interval, (begin, end): number => {
        while (at + 1 < run.length && run[at + 1]!.second <= begin) ++at;
        let most: number = 0;
        for (
          let one: number = at;
          one < run.length && (one === at || run[one]!.second <= end);
          ++one
        )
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

  /**
   * Prove that every second of an interval inside a part holds. It answers `false` where it does not tell, and `null`
   * where no shorter interval of the part would tell either. It also gets what was read at the begin of that part, which
   * holds. Absent, everything is read.
   */
  readonly within?: (interval: IAutoMovieMotionInterval, first: ISampled) => boolean | null;

  /** Whether the answer keeps the gaps between passing readings that `within` left open. */
  readonly retains?: boolean;

  /**
   * Prove that what is held stays within its tolerance between two readings of a part that both hold. It answers
   * `false` where a shorter time can still be proved, and `null` where nothing in the part can. Absent, the readings
   * and the peaks of a cubic between them decide.
   */
  readonly between?: (from: ISampled, to: ISampled, part: IMovementPart) => boolean | null;

  /** Seconds below which an interval without a proof stays between its two readings. Absent, the ordinary ones suffice. */
  readonly finest?: number;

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

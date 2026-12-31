import type { HumanGirthMiss } from "./HumanGirthMiss";
import type { IHumanLimbRest } from "./IHumanLimbRest";
import type { IHumanLimbTube } from "./IHumanLimbTube";

/**
 * Fit all moving tape planes on the same skin. Each trial reads them
 * after placing the sections and applying any standing correction.
 * Retain the readings, station solution and findings of one trial.
 */
export function fitHumanObliqueTapes(
  tapes: readonly ITape[],
  lay: (
    factors: Readonly<Record<string, number>>,
    rest?: IHumanLimbRest,
    report?: HumanGirthMiss,
  ) => IHumanLimbTube,
  miss?: HumanGirthMiss,
  earlier?: IHumanLimbRest,
): IHumanLimbTube {
  let rest = earlier;
  let factors: Readonly<Record<string, number>> = {};
  let previous: Readonly<Record<string, number>> | undefined;
  let lengths: readonly (number | null)[] | undefined;
  // A repeated observation of the same plane contributes one equation.
  // Read every occurrence on every trial before deciding whether they agree.
  const controls: number[] = [];
  const equations = new Map<string, number>();
  for (const [i, { tape }] of tapes.entries()) {
    if (equations.has(tape)) continue;
    equations.set(tape, controls.length);
    controls.push(i);
  }
  const shared = controls.length < tapes.length;
  let inverse: number[][] | undefined;
  let best: ITrial | undefined;
  const lost: string[] = [];
  for (let round = 0; round < ROUNDS; ++round) {
    const findings: Parameters<HumanGirthMiss>[] = [];
    const tube = lay(factors, rest, miss ? (...one) => findings.push(one) : undefined);
    let absent = 0;
    let worst = tube.rest?.worst ?? 0;
    let error = 0;
    const missing: number[] = [];
    const drawn = tapes.map(({ read, asked }, i) => {
      const length = read(tube, (turn) => { missing[i] = turn; });
      if (length === null || !(length > 0 && length < Infinity)) {
        ++absent;
        if (miss && best && best.drawn[i] !== null)
          lost[i] ??= missing[i] === undefined
            ? "A discarded trial had no measurable perimeter."
            : `A discarded trial missed direction ${missing[i]} degrees.`;
        return null;
      }
      error = Math.max(error, Math.abs(asked - length));
      return length;
    });
    worst = Math.max(worst, error / EVEN);
    if (!best || absent < best.absent || (absent === best.absent &&
      (worst < best.worst || (worst === best.worst && error < best.error))))
      best = { tube, findings, missing, drawn, absent, worst, error };
    // A missing cut has no slope. Correct any other measurable planes
    // together, then read the missing one again on the resulting skin.
    if (error < EVEN || round + 1 === ROUNDS) break;
    const distinct = shared && tapes.some(({ tape, level, asked }, i) => {
      const first = controls[equations.get(tape)!]!;
      return level !== tapes[first]!.level || asked !== tapes[first]!.asked || drawn[i] !== drawn[first];
    });
    if (absent || distinct) inverse = undefined;
    else if (controls.length > 1) {
      // Each row of the inverse maps millimetres on all tapes to one
      // section scale. The first trial assumes proportional growth.
      // Broyden's inverse update enforces H Δlength = Δscale while
      // preserving H on vectors perpendicular to the measured change.
      if (!inverse || !lengths || !previous) {
        inverse = controls.map((i) =>
          controls.map((j) => i === j ? (factors[tapes[i]!.tape] ?? 1) / drawn[i]! : 0));
      } else {
        const change = controls.map((i) => drawn[i]! - lengths![i]!);
        const square = change.reduce((sum, value) => sum + value * value, 0);
        if (square > 0 && square < Infinity) {
          for (const [i, row] of inverse.entries()) {
            const name = tapes[controls[i]!]!.tape;
            const step = (factors[name] ?? 1) - (previous[name] ?? 1);
            const expected = row.reduce((sum, value, j) => sum + value * change[j]!, 0);
            const weight = (step - expected) / square;
            for (let j = 0; j < row.length; ++j) row[j] = row[j]! + weight * change[j]!;
          }
        } else inverse = undefined;
      }
    }
    const next: Record<string, number> = { ...factors };
    const groups = shared && !inverse ? new Map<string, IResponse[]>() : undefined;
    tapes.forEach(({ tape, asked }, i) => {
      const length = drawn[i];
      if (length === null || length === undefined) return;
      const factor = factors[tape] ?? 1;
      if (inverse) {
        const index = equations.get(tape)!;
        if (controls[index] !== i) return;
        const row = inverse[index]!;
        const shift = row.reduce((sum, gain, j) => {
          const k = controls[j]!;
          return sum + gain * (tapes[k]!.asked - drawn[k]!);
        }, 0);
        // As for the scalar secant, reject a reversed or ill-scaled
        // self response. A missing plane already reset the whole block.
        const gain = row[index]! * length / factor;
        if (gain > 0.1 && gain < 10 && Math.abs(shift) <= 0.5 * factor) {
          next[tape] = factor + shift;
          return;
        }
      }
      const delta = factor - (previous?.[tape] ?? 1);
      const last = lengths?.[i];
      const slope = last !== null && last !== undefined && delta !== 0 ? (length - last) / delta : 0;
      const base = length / factor;
      const gain = slope > 0.1 * base && slope < 10 * base ? slope : base;
      const change = (asked - length) / gain;
      if (!groups) next[tape] = bounded(factor, change);
      else {
        const rows = groups.get(tape);
        if (rows) rows.push({ change, gain });
        else groups.set(tape, [{ change, gain }]);
      }
    });
    if (groups)
      for (const [tape, rows] of groups)
        next[tape] = bounded(factors[tape] ?? 1, balance(rows));
    rest = tube.rest;
    previous = factors;
    lengths = drawn;
    factors = next;
  }
  const selected = best!;
  if (miss) {
    for (const finding of selected.findings) miss(...finding);
    tapes.forEach(({ tape, level, asked }, i) => {
      const length = selected.drawn[i];
      if (length === null || length === undefined) {
        const turn = selected.missing[i];
        miss.missing?.(tape, level, asked, turn === undefined
          ? "The plane has no measurable perimeter."
          : `The plane misses direction ${turn} degrees.`);
        return;
      }
      if (lost[i] !== undefined) miss.missing?.(tape, level, asked, lost[i]);
      if (Math.abs(asked - length) >= EVEN) miss(tape, level, asked, length);
    });
  }
  const { tube, absent, worst } = selected;
  // A subsequent caliper trial must keep this tape in its comparison.
  return tube.rest ? { ...tube, rest: { ...tube.rest, absent, worst } } : tube;
}

function bounded(factor: number, change: number): number {
  return Math.max(0.5 * factor, Math.min(1.5 * factor, factor + change));
}

interface IResponse {
  readonly change: number;
  readonly gain: number;
}

/**
 * Several planes can share one scale. For a common error e in mm, each
 * permits a step within e / gain of its own zero. The last pair of these
 * intervals to meet fixes the least possible worst error. Repeating a
 * reading or reversing their order leaves the same step.
 */
function balance(rows: readonly IResponse[]): number {
  let step: number = rows[0]!.change;
  let worst: number = 0;
  for (const high of rows)
    for (const low of rows) {
      if (high.change <= low.change) continue;
      const error = (high.change - low.change) / (1 / high.gain + 1 / low.gain);
      if (error > worst) {
        worst = error;
        step = low.change + error / low.gain;
      }
    }
  return step;
}

interface ITape {
  readonly tape: string;
  readonly level: number;
  readonly asked: number;
  read(tube: IHumanLimbTube, missing: (turn: number) => void): number | null;
}

interface ITrial {
  readonly tube: IHumanLimbTube;
  readonly findings: readonly Parameters<HumanGirthMiss>[];
  readonly missing: readonly number[];
  readonly drawn: readonly (number | null)[];
  readonly absent: number;
  readonly worst: number;
  readonly error: number;
}

/** Original oblique perimeter tolerance in millimetres. */
const EVEN: number = 0.05;
/** ESTIMATE from the coupled shoulder fit. */
const ROUNDS: number = 8;

import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  IAutoMovieResolvedPieces,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import { countPassed } from "../approach-laying/countPassed";
import { readTerm } from "../approach-laying/readTerm";
import { coverTime } from "../curve-writing/coverTime";
import { overwriteCurve } from "../curve-writing/overwriteCurve";
import { standCurve } from "../curve-writing/standCurve";
import { coordinateLimits } from "../joint-keeping/coordinateLimits";
import { addCurves } from "../least-work/addCurves";
import { coordinateTolerance } from "../least-work/coordinateTolerance";
import { couplingCoordinates } from "../least-work/couplingCoordinates";
import { statementInterval } from "../least-work/statementInterval";
import type { IMovement } from "../leg-solving/IMovement";
import type { ITimed } from "../leg-solving/ITimed";
import { scalePieces } from "../motion-addition/scalePieces";
import { listAtoms } from "../staging-reading/listAtoms";
import type { ISolvedKnot } from "./ISolvedKnot";
import { easeContactGap } from "./easeContactGap";
import { fitHeldRates } from "./fitHeldRates";

/**
 * Ease joints that can move together while keeping the instantaneous velocity
 * of every contact. Never change a knot value or a rate at a change of contact.
 * A change is accepted for the whole group or for none of it.
 */
export function easeHeldRates(
  timed: ITimed,
  below: readonly IAutoMovieResolvedPieces[],
  part: IAutoMovieResolvedPieces,
  knots: readonly ISolvedKnot[],
  movement?: Pick<IMovement, "corrections" | "raised" | "runs" | "locks">,
): IAutoMovieResolvedPieces {
  if (
    knots.length < 3 ||
    !knots.some((knot) => knot.parts.some((one) => one.rateTies))
  )
    return part;
  const { body, interval } = part;
  const { schedule, staging, reads } = timed;
  const { id, rig } = staging.bodies[body]!;
  // Leave both sides of each moving bound or coupling on their checked paths.
  // Other joints of that body can still change rate together.
  const shaped = new Set(
    rig.couplings.flatMap((one) => couplingCoordinates(rig, one)),
  );
  const edgeWindows = new Map<number, { readonly start: number; readonly end: number }[]>();
  const addEdgeWindow = (axis: number, start: number, end: number): void => {
    if (start >= end) return;
    let list = edgeWindows.get(axis);
    if (list === undefined) {
      list = [];
      edgeWindows.set(axis, list);
    }
    list.push({ start, end });
  };
  for (const [axis, { by }] of rig.coordinates.entries())
    if (by !== null) {
      shaped.add(axis);
      shaped.add(by.coordinate);
    }
  const cuts = new Set(timed.touches?.map(({ second }) => second));
  for (const n of timed.struck ??
    [])
    cuts.add(schedule.seconds[staging.statements[n]!.from]!);
  const overlaps = (time: typeof interval) => time.start < interval.end &&
    time.end > interval.start;
  if (
    movement?.runs.some(({ run }) => run.pieces.some((one) => one.body === body && overlaps(one.interval)))
  )
    return part;
  for (const [axis, curve] of part.coordinates.entries()) {
    if (!curve) {
      shaped.add(axis);
      continue;
    }
    if (movement?.locks)
      for (const lock of movement.locks)
        if (lock.body === body && lock.coordinate === axis && overlaps(lock.interval))
          addEdgeWindow(axis, lock.interval.start, lock.interval.end);
    if (movement?.raised)
      for (const one of movement.raised)
        if (one.body === body && one.coordinates[axis] && overlaps(one.interval))
          addEdgeWindow(axis, one.interval.start, one.interval.end);
    if (movement?.corrections)
      for (const one of movement.corrections)
        if (one.body === body && one.coordinates[axis] && overlaps(one.interval))
          addEdgeWindow(axis, one.interval.start, one.interval.end);
    for (const n of reads.bodies[body]!.coordinates[axis]!) {
      const one = staging.statements[n]!;
      const time = statementInterval(one, schedule);
      if (!time || one.statement.type === "condition") continue;
      if (
        one.statement.type === "addition" &&
        !listAtoms(one).some(
          (atom) =>
            atom.path[0] === "on" &&
            atom.path[2] !== "in" &&
            atom.type === "coordinate" &&
            atom.use.body === body &&
            atom.use.coordinates.includes(axis),
        )
      )
        continue;
      if (
        one.statement.type === "meeting" ||
        one.statement.type === "relation" ||
        one.statement.type === "base"
      ) {
        cuts.add(time.start);
        cuts.add(time.end);
        if (one.statement.type === "relation") {
          const { begin, end } = one.statement;
          if (begin) {
            const over: number = typeof begin.over === "number" ? begin.over : 0;
            if (over > 0) {
              cuts.add(time.start + over);
              addEdgeWindow(axis, time.start - over, time.start + over);
            }
            if (begin.clear !== undefined || begin.approach !== undefined)
              addEdgeWindow(axis, -Infinity, time.start);
          }
          if (end) {
            const over: number = typeof end.over === "number" ? end.over : 0;
            if (over > 0) {
              cuts.add(time.end - over);
              addEdgeWindow(axis, time.end - over, time.end + over);
            }
            if (end.clear !== undefined)
              addEdgeWindow(axis, time.end, Infinity);
          }
        }
      } else if (
        one.statement.type === "goal" &&
        one.statement.aim.type === "frame" &&
        time.start < time.end
      ) {
        cuts.add(time.start);
        cuts.add(time.end);
        if (one.statement.approach)
          addEdgeWindow(axis, -Infinity, time.start);
      } else if (
        overlaps(time) &&
        (time.start !== time.end ||
        one.statement.type !== "goal" ||
        one.statement.approach)
      )
        shaped.add(axis);
    }
  }
  const borders = [...cuts].sort((a, b) => a - b);
  let at = 0;
  let coordinates: (IAutoMovieStagedCurve | null)[] | undefined;
  let axes: number[] = [];
  const rows: Float64Array[][] = [];
  // A run consists of interior knots, plus one fixed neighbour on either side.
  for (let i = 1; i + 1 < knots.length; ++i) {
    const knot = knots[i]!;
    const left = knots[i - 1]!.second;
    const right = knots[i + 1]!.second;
    while (at < borders.length && borders[at]! <= left) ++at;
    const isFixedAt = (axis: number): boolean =>
      shaped.has(axis) ||
      (edgeWindows.get(axis)?.some((w) => w.start < right && left < w.end) ?? false);
    const group = left < knot.second && knot.second < right && (borders[at] ?? Infinity) >= right
      ? groupAt(knot, body, isFixedAt)
      : null;
    if (
      !group ||
      group.axes.length !== axes.length ||
      axes.some((axis, j) => axis !== group.axes[j])
    ) {
      const shared = rows.length > 0;
      if (shared) fit(i);
      rows.length = 0;
      axes = group?.axes ?? [];
      // A new set of coordinates shares a fixed border with the old one.
      if (shared && group) continue;
    }
    if (group) rows.push(group.rows);
  }
  if (rows.length) fit(knots.length - 1);
  return coordinates ? { ...part, coordinates } : part;

  function fit(to: number): void {
    const own = knots.slice(to - rows.length - 1, to + 1);
    const times = Float64Array.from(own, ({ second }) => second);
    const time = { start: times[0]!, end: times.at(-1)! };
    const base = below.find(
      (one) => one.body === body && one.interval.start <= time.start && time.end <= one.interval.end,
    );
    if (!base || time.start < interval.start || interval.end < time.end) return;
    const tracks = axes.map((axis) => {
      const curve = part.coordinates[axis]!;
      const under = coverTime(
        base.coordinates[axis] ?? standCurve("scalar", [base.still[axis]!], base.interval),
        time,
      );
      const sum = addCurves(under, coverTime(curve, time));
      const { least, most } = rig.coordinates[axis]!;
      const { speed, acceleration } = coordinateLimits(id, rig, axis);
      const limits = {
        least,
        most,
        speed: speed?.limit.value ?? Infinity,
        acceleration: acceleration?.limit.value ?? Infinity,
      };
      const tolerance = coordinateTolerance(
        rig,
        axis,
        staging.staging.tolerance,
      );
      return { axis, curve, under, sum, limits, tolerance };
    });
    const known = new Set(times);
    if (tracks.some(({ sum }) => sum.times.some((second) => !known.has(second))) ||
      !tracks.some(({ sum, limits, tolerance }) => (countPassed(sum, limits, tolerance) & 1) !== 0)) return;
    const values: Float64Array[] = [];
    const rates: Float64Array[] = [];
    for (const [i, second] of times.entries()) {
      const terms = tracks.map(({ sum }) =>
        readTerm(sum, second, i === times.length - 1 ? "left" : "right"),
      );
      values.push(Float64Array.from(terms, ([value]) => value));
      rates.push(Float64Array.from(terms, ([, rate]) => rate));
    }
    const answer = fitHeldRates(times, values, rates, [[], ...rows, []]);
    if (!answer) return;
    const changes: IAutoMovieStagedCurve[] = [];
    for (
      const [j, { limits, tolerance, under, curve }] of
      tracks.entries()
    ) {
      const coefficients = new Float64Array(4 * (times.length - 1));
      for (let i = 1; i < times.length; ++i)
        AutoMovieGeometryCubicPieceOperations.writeCubicPiece(coefficients, 4 * (i - 1), times[i]! - times[i - 1]!,
          0, answer[i - 1]![j]! - rates[i - 1]![j]!, 0, answer[i]![j]! - rates[i]![j]!);
      // A change of tangent contributes no displacement on either side of the last key.
      let change = addCurves(coverTime(curve, time), {
        kind: "scalar",
        width: 1,
        times,
        coefficients,
      });
      const result = addCurves(under, change);
      const passed = countPassed(result, limits, tolerance);
      if (passed !== 0) {
        if (passed !== 1) return;
        const finished = easeContactGap(result, limits, tolerance);
        if (finished === null) return;
        change = addCurves(finished, scalePieces(under, -1));
      }
      changes.push(change);
    }
    coordinates ??= [...part.coordinates];
    for (const [j, axis] of axes.entries())
      coordinates[axis] = overwriteCurve({
        kind: "scalar", before: coordinates[axis]!, values: new Float64Array(1), time, life: interval, curve: changes[j]!,
      });
  }
}

/**
 * Rows constrain changes in rate. Fixed joints contribute zero change to
 * every row, including a row shared with joints that may still turn.
 */
function groupAt(
  knot: ISolvedKnot,
  body: number,
  isFixed: (axis: number) => boolean,
) {
  if (knot.before || knot.yields?.length || knot.carried?.length) return null;
  const index = knot.asked.findIndex((part) =>
    part.unknowns.some((one) => one.body === body),
  );
  const part = knot.parts[index];
  if (!part?.rateTies || !part.eased || part.stopped !== "settled" ||
    knot.asked.some((one, i) => one.after.includes(index) || (i !== index && one.unknowns.some((
      own,
    ) => own.body === body)))) return null;
  let offset = 0;
  for (const unknown of knot.asked[index]!.unknowns) {
    if (unknown.root) offset += 6;
    if (unknown.body === body) {
      const used = new Set(
        part.rateTies.flatMap((row) => row.map(([column]) => column)),
      );
      const columns = Array.from(unknown.coordinates.keys()).filter((j) =>
        used.has(offset + j) && !isFixed(unknown.coordinates[j]!),
      );
      if (columns.length < 2) return null;
      const axes = columns.map((j) => unknown.coordinates[j]!);
      const projection = new Map(columns.map((column, j) => [offset + column, j]));
      const rows: Float64Array[] = [];
      for (const row of part.rateTies) {
        let terms: Float64Array | undefined;
        for (const term of row) {
          const position = projection.get(term[0]);
          if (position === undefined) continue;
          terms ??= new Float64Array(columns.length);
          terms[position] = term[1];
        }
        // A singleton still pins its one remaining joint.
        if (terms) rows.push(terms);
      }
      return { axes, rows };
    }
    offset += unknown.coordinates.length;
  }
  return null;
}

import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { IPoseProblem } from "./IPoseProblem";
import type { IPoseRow } from "./IPoseRow";
import type { IPoseState } from "./IPoseState";
import type { IRateRow } from "./IRateRow";
import { projectPins } from "./projectPins";
import { sharpnessOf } from "./sharpnessOf";

/**
 * Remove residual slip shared by several pins after damping. A weak joint
 * may yield without the frame having to move. Project just the remaining
 * velocity through the free columns, and retain the damped answer if this
 * would need a large turn or disturb a constraint of the same or higher rank.
 */
export function holdVelocity(
  { props, freedoms, bodies, statements }: IPoseProblem,
  state: IPoseState,
  rates: Float64Array,
  still: number,
  constraints: () => readonly (readonly IRateRow[])[],
): Float64Array {
  if (state.findings.length || props.masses.length || props.solids?.pairs.length ||
    props.reach || props.rates || bodies.length !== 1 || !bodies[0]!.root ||
    !statements.some((index) => props.staging.statements[index]!.statement.type === "relation")) return rates;
  const along = (row: Float64Array, step: Float64Array): number =>
    row.reduce((sum, value, i) => sum + value * step[i]!, 0);
  for (const rows of state.rows) {
    const groups = new Map<number, IPoseRow[]>();
    const pins: IPoseRow[] = [];
    const errors: number[] = [];
    let missed = false;
    for (const row of rows) {
      if (row.ask?.type !== "hold" || row.ask.surfaces !== null ||
        row.statement < 0 || props.staging.statements[row.statement]!.statement.type !== "relation" ||
        row.unit !== "m" || row.lower !== row.upper || row.drift === null) continue;
      const group = groups.get(row.statement);
      if (group) group.push(row);
      else groups.set(row.statement, [row]);
      const error = row.rate - row.drift - along(row.change, rates);
      pins.push(row);
      errors.push(error);
      if (Math.abs(error * row.tolerance) > still) missed = true;
    }
    if (!missed) continue;
    for (const group of groups.values())
      if (group.length !== 3 || group.reduce((sum, row) => sum + row.lower * row.lower, 0) > 1)
        return rates;
    const asked = constraints();
    const count = freedoms.length;
    // A frame fixes rotation as well as translation. Holding a damped
    // angular residual unchanged can make a stationary point on a long
    // arm slip even though the whole frame admits a stationary solution.
    const angles = rows.filter((row) =>
      groups.has(row.statement) && row.ask?.type === "hold" &&
      row.unit === "deg" && row.lower === row.upper && row.drift !== null);
    const held = new Set(pins.map(({ change }) => change));
    // The first rank holds box and coupled range limits. A row discarded
    // for the requested side cannot acquire a rate from a projection.
    const rank = asked.findIndex((level) => level.some((row) => held.has(row.change)));
    if (rank < 0 || pins.some(({ change }) => !asked[rank]!.some((row) =>
      row.change === change && row.least === row.most))) return rates;
    const metAngles: IPoseRow[] = [];
    const metErrors: number[] = [];
    const freeAngles: IPoseRow[] = [];
    const freeErrors: number[] = [];
    for (const angle of angles) {
      if (!asked[rank]!.some((row) => row.change === angle.change && row.least === row.most)) continue;
      held.add(angle.change);
      const error = angle.rate - angle.drift! - along(angle.change, rates);
      if (Math.abs(error * angle.tolerance) <= still) {
        metAngles.push(angle);
        metErrors.push(error);
      } else {
        freeAngles.push(angle);
        freeErrors.push(error);
      }
    }
    const equalities: IRateRow[] = [];
    const inequalities: IRateRow[] = [];
    for (let i = 0; i <= rank; ++i) {
      const level = asked[i]!;
      for (let j = i === 0 ? count : 0; j < level.length; ++j) {
        const row = level[j]!;
        if (row.turn) return rates;
        if (held.has(row.change)) continue;
        if (row.least === row.most) equalities.push(row);
        else inequalities.push(row);
      }
    }
    const baseFree = Uint8Array.from(freedoms, (_, i) => {
      const limit = asked[0]![i]!;
      return limit.least === limit.most ? 0 : 1;
    });
    const project = (
      targetPins: readonly IPoseRow[],
      targetErrors: readonly number[],
    ): Float64Array | null => {
      const free = baseFree.slice();
      const activeIneq = new Set<number>();
      for (let pass = 0; pass <= count + inequalities.length; ++pass) {
        const changes: Float64Array[] = [
          ...targetPins.map(({ change }) => change),
          ...equalities.map(({ change }) => change),
          ...Array.from(activeIneq, (index) => inequalities[index]!.change),
        ];
        const right = new Float64Array(changes.length);
        for (let i = 0; i < targetErrors.length; ++i) right[i] = targetErrors[i]!;
        const step = projectPins(changes, state.ease.bends, free)(right);
        const candidate = rates.map((value, i) => value + step[i]!);
        if (candidate.some(AutoMovieGeometryMath.overflowsBinary64)) return null;
        let blocked = false;
        for (let i = 0; i < count; ++i) {
          if (!free[i]) continue;
          // The solved rates stand at their bounds only to within `still`.
          const limit = asked[0]![i]!;
          if (candidate[i]! < limit.least - still || candidate[i]! > limit.most + still) {
            free[i] = 0;
            blocked = true;
          }
        }
        for (const [index, row] of inequalities.entries()) {
          if (activeIneq.has(index)) continue;
          const value = along(row.change, candidate);
          if (value < row.least - still || value > row.most + still) {
            activeIneq.add(index);
            blocked = true;
          }
        }
        if (blocked) continue;
        const turn = freedoms.reduce((largest, { kind }, i) =>
          kind === "spin" || kind === "turn" ? Math.max(largest, Math.abs(step[i]!)) : largest, 0);
        const holds: boolean =
          candidate.every((value, i) => {
            const limit = asked[0]![i]!;
            return value >= limit.least - still && value <= limit.most + still;
          }) &&
          targetPins.every((pin) =>
            turn * turn * sharpnessOf(bodies, pin.unit, pin.tolerance) <= 1 &&
            Math.abs(along(pin.change, candidate) - (pin.rate - pin.drift!)) * pin.tolerance <= still) &&
          equalities.every(({ change }) => Math.abs(along(change, candidate) - along(change, rates)) <= still) &&
          inequalities.every(({ change, least, most }) => {
            const value = along(change, candidate);
            return value >= least - still && value <= most + still;
          });
        return holds ? candidate : null;
      }
      return null;
    };
    const allAngles = [...metAngles, ...freeAngles];
    const allAngleErrors = [...metErrors, ...freeErrors];
    // Try holding all frame rotations first. When a rotation already
    // yielded without an independent direction, keep only the met
    // rotations exact so the remaining joint can still zero contact slip.
    return (allAngles.length > 0 ? project([...pins, ...allAngles], [...errors, ...allAngleErrors]) : null) ??
      (freeAngles.length > 0 && metAngles.length > 0 ? project([...pins, ...metAngles], [...errors, ...metErrors]) : null) ??
      project(pins, errors) ??
      rates;
  }
  return rates;
}

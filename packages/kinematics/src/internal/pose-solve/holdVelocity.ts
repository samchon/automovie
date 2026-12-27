import type { IPoseProblem } from "./IPoseProblem";
import type { IPoseRow } from "./IPoseRow";
import type { IPoseState } from "./IPoseState";
import type { IRateRow } from "./IRateRow";
import { prepareBalance } from "./prepareBalance";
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
    const changes = pins.map(({ change }) => change);
    const held = new Set(changes);
    const free = Uint8Array.from(freedoms, (_, i) => {
      const limit = asked[0]![i]!;
      return limit.least === -Infinity && limit.most === Infinity ? 1 : 0;
    });
    // The first rank holds box and coupled range limits. A row discarded
    // for the requested side cannot acquire a rate from a projection.
    const rank = asked.findIndex((level) => level.some((row) => held.has(row.change)));
    if (rank < 0 || pins.some(({ change }) => !asked[rank]!.some((row) =>
      row.change === change && row.least === row.most))) return rates;
    const positions = pins.length;
    for (const angle of angles) {
      if (!asked[rank]!.some((row) => row.change === angle.change && row.least === row.most)) continue;
      changes.push(angle.change);
      held.add(angle.change);
      pins.push(angle);
      errors.push(angle.rate - angle.drift! - along(angle.change, rates));
    }
    for (let i = 0; i <= rank; ++i) {
      const level = asked[i]!;
      for (let j = i === 0 ? count : 0; j < level.length; ++j) {
        const row = level[j]!;
        if (row.turn) return rates;
        if (held.has(row.change)) continue;
        changes.push(row.change);
        errors.push(0);
      }
    }
    const balance = prepareBalance(changes, state.ease.bends, free);
    const project = (count: number): Float64Array | null => {
      const right = Float64Array.from(errors, (value, i) => i < count ? value : 0);
      const step = balance.pull(balance.load(right));
      const turn = freedoms.reduce((largest, { kind }, i) =>
        kind === "spin" || kind === "turn" ? Math.max(largest, Math.abs(step[i]!)) : largest, 0);
      const candidate = rates.map((value, i) => value + step[i]!);
      if (candidate.some((value) => !Number.isFinite(value)) ||
        pins.some(({ unit, tolerance }) => turn * turn * sharpnessOf(bodies, unit, tolerance) > 1) ||
        changes.some((change, i) => {
          const pin = i < count ? pins[i] : undefined;
          const expected = pin === undefined ? along(change, rates) : pin.rate - pin.drift!;
          return !(Math.abs(along(change, candidate) - expected) * (pin?.tolerance ?? 1) <= still);
        }))
        return null;
      return candidate;
    };
    // A yielded rotation can lack an independent direction even when
    // the contact points can stand still. Keep that angular velocity
    // exactly in the second projection, using the same factorisation.
    return project(pins.length) ??
      (pins.length > positions ? project(positions) : null) ?? rates;
  }
  return rates;
}

import type { IPoseProblem } from "./IPoseProblem";
import type { IPoseRow } from "./IPoseRow";
import type { IPoseState } from "./IPoseState";
import { prepareBalance } from "./prepareBalance";
import { projectPins } from "./projectPins";
import { sharpnessOf } from "./sharpnessOf";

/**
 * Eliminate the remaining translation of a set of frame pins. Each full
 * frame has orthogonal world directions, so the common least-squares
 * translation is the weighted mean of their world displacements. Only
 * the first affected rank may choose it. The caller remeasures all ranks.
 */
export function heldShift(
  { props, bodies, freedoms, work }: IPoseProblem,
  state: IPoseState,
): Float64Array | null {
  const [body] = bodies;
  if (bodies.length !== 1 || !body?.root || props.solids?.pairs.length || props.masses.length ||
    props.rates !== null || state.findings.length) return null;
  const first = body.first;
  for (const rank of state.rows) {
    const pins = new Map<number, IPoseRow[]>();
    for (const row of rank) {
      if (row.implied || (row.change[first] === 0 && row.change[first + 1] === 0 &&
        row.change[first + 2] === 0)) continue;
      const { ask, statement } = row;
      if (ask?.type !== "hold" || ask.surfaces !== null || statement < 0 ||
        props.staging.statements[statement]!.statement.type !== "relation" ||
        row.unit !== "m" || row.lower !== row.upper) return null;
      const group = pins.get(statement);
      if (group) group.push(row);
      else pins.set(statement, [row]);
    }
    if (!pins.size) continue;
    let missed = false;
    let weight = 0;
    const step = new Float64Array(freedoms.length);
    for (const group of pins.values()) {
      if (group.length !== 3) return null;
      const { tolerance, weight: share } = group[0]!;
      weight += share / (tolerance * tolerance);
      if (group.reduce((sum, row) => sum + row.lower * row.lower, 0) > 1)
        missed = true;
      for (const row of group)
        for (let i = first; i < first + 3; ++i)
          step[i] = step[i]! + row.change[i]! * row.lower * row.weight;
    }
    if (!missed || weight <= 0) return null;
    for (let i = first; i < first + 3; ++i) {
      const value = step[i]! / weight;
      if (Math.abs(value) > freedoms[i]!.step ||
        value < state.box.least[i]! || value > state.box.most[i]!)
        return null;
      step[i] = value;
    }
    // A shared translation cannot remove opposing errors of two limbs.
    // Project the remaining frame errors together through their joints,
    // retaining the common translation when it already serves every pin.
    let fits = true;
    let breaks = false;
    for (const group of pins.values()) {
      let square = 0;
      for (const row of group) {
        let left = row.lower;
        for (let i = first; i < first + 3; ++i) left -= row.change[i]! * step[i]!;
        square += left * left;
      }
      if (square > 1) {
        fits = false;
        if (group.reduce((sum, row) => sum + row.lower * row.lower, 0) <= 1) breaks = true;
      }
    }
    if (fits) return step;
    if (pins.size > 1 && freedoms.length > 6 && !state.box.dents.length && !props.reach) {
      const rows = rank.filter((row) => pins.has(row.statement) && !row.implied &&
        row.ask?.type === "hold" && row.lower === row.upper);
      // One residual per row keeps the system finite at a straight
      // joint. A turn costs the square of its departure from the
      // tangent in units of the contact tolerance.
      const width = freedoms.length;
      const size = width + rows.length;
      const curvature = Math.max(...rows.map(({ unit, tolerance }) => sharpnessOf(bodies, unit, tolerance)));
      const weights = Float64Array.from({ length: size }, (_, i) =>
        i >= width ? rows[i - width]!.weight :
          freedoms[i]!.kind === "turn" || freedoms[i]!.kind === "spin" ? curvature : 1);
      const matrix = rows.map(({ change }, index) => {
        const row = new Float64Array(size);
        row.set(change);
        row[width + index] = 1;
        return row;
      });
      const { least, most, lines } = state.box;
      const free = Uint8Array.from(weights, (_, i) => i < width && least[i] === most[i] ? 0 : 1);
      const changes = rows.map(({ change }) => change);
      // What the unknowns that have reached a stop have moved. A hinge
      // resting at a stop can still fold inward, so only a step past the
      // room presses one. The first one reached stays at its stop, and the
      // others serve what it leaves. So no room, however small, shortens
      // the step of the others.
      const pressed = new Float64Array(width);
      for (;;) {
        const target = Float64Array.from(rows, ({ change, lower }) =>
          change.reduce((left, value, i) => left - value * pressed[i]!, lower));
        const add = (step: Float64Array): Float64Array => step.map((value, i) => value + pressed[i]!);
        // Use the exact tangent when every pin agrees and the step
        // stays inside the local curvature and joint limits. Otherwise
        // share the residual, including at a singular chain.
        const exact = add(projectPins(changes, weights.subarray(0, width), free)(target));
        if (exact.every((value, i) => value >= least[i]! &&
          value <= most[i]! && Math.abs(value) <= freedoms[i]!.step &&
          (freedoms[i]!.kind !== "turn" && freedoms[i]!.kind !== "spin" || value * value * curvature <= 1)) &&
          lines.every(({ terms, room }) => terms.reduce((sum, [i, factor]) => sum + factor * exact[i]!, 0) <= room) &&
          rows.every(({ change, lower }) => Math.abs(change.reduce((left, value, i) =>
            left - value * exact[i]!, lower)) <= EXACT_RESIDUAL))
          return exact;
        const balance = prepareBalance(matrix, weights, free, undefined, work);
        const linked = add(balance.pull(balance.load(target)).slice(0, width));
        let fraction = 1;
        let reached = 1;
        let stop = -1;
        for (const [i, value] of linked.entries()) {
          if (value === 0) continue;
          fraction = Math.min(fraction, freedoms[i]!.step / Math.abs(value));
          if (free[i] === 0) continue;
          const part = (value > 0 ? most[i]! : -least[i]!) / Math.abs(value);
          if (part < reached) [reached, stop] = [part, i];
        }
        if (stop >= 0 && reached < fraction) {
          free[stop] = 0;
          pressed[stop] = linked[stop]! > 0 ? most[stop]! : least[stop]!;
          continue;
        }
        for (const { terms, room } of lines) {
          const used = terms.reduce((sum, [i, factor]) => sum + factor * linked[i]!, 0);
          if (used > room) fraction = Math.min(fraction, room / used);
        }
        if (fraction <= 0) break;
        if (fraction < 1) for (const [i, value] of linked.entries()) linked[i] = value * fraction;
        if (linked.every((value, i) => Math.abs(value) <= freedoms[i]!.step &&
          value >= least[i]! && value <= most[i]!) &&
          lines.every(({ terms, room }) => terms.reduce((sum, [i, factor]) => sum + factor * linked[i]!, 0) <= room))
          return linked;
        break;
      }
    }
    return breaks ? null : step;
  }
  return null;
}

/**
 * Normalized pin residual (in units of declared contact tolerance) accepted for an exact tangent
 * projection, matching `stepRanks`'s `1e-4` linearized solve tolerance (0.01% of contact tolerance).
 */
const EXACT_RESIDUAL: number = 1e-4;

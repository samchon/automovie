import type { IPoseProblem } from "./IPoseProblem";
import type { IPoseState } from "./IPoseState";
import { SETTLED } from "./SETTLED";
import { movePose } from "./movePose";
import { readState } from "./readState";

/**
 * A keyed shaft can set a gear by a two-term equality, and that gear
 * can drive many table followers. When every freedom is determined,
 * there is no remaining choice of departure to make by balancing rows.
 * Read the complete pose again, including ranges and one-way stops.
 */
export function keyedDrive(problem: IPoseProblem, start: IPoseState): IPoseState | null {
  const { bodies, freedoms, props, ground } = problem;
  if (bodies.length !== 1 || props.solids || problem.additions.length ||
    problem.ties.length || problem.joints.length || problem.bends.length ||
    problem.masses.length || problem.posture || !problem.statements.length) return null;
  const { rig, body, columns, root } = bodies[0]!;
  if (root || rig.shares.length || !rig.couplings.some((law) => law.type === "table") ||
    !rig.couplings.some((law) => law.type === "sum" && law.least === law.most)) return null;

  const initial = start.pose.bodies.find((one) => one.body === body)!;
  const known = new Map<number, number>();
  for (const number of problem.statements) {
    if (props.staging.statements[number]!.statement.type !== "keys") return null;
    for (const ask of ground.asks.get(number)!) {
      if (ask.type !== "values") return null;
      for (const { use, asked } of ask.values) {
        if (use.body !== body || use.coordinates.length !== 1 || asked.least !== asked.most) return null;
        const axis = use.coordinates[0]!;
        if (known.has(axis) && known.get(axis) !== asked.least) return null;
        known.set(axis, asked.least);
      }
    }
  }
  // Use only exact two-term equations. A range, including an
  // engaged freewheel, is checked below and never selects a value.
  for (const law of rig.couplings) {
    if (law.type === "table") continue;
    if (law.type !== "sum" || law.while || law.engaged || law.oneWay) return null;
    if (law.least !== law.most || law.coordinates.length !== 2 || law.tables || law.times) continue;
    const [a, b] = law.coordinates;
    if (known.has(a!) === known.has(b!)) continue;
    const at = known.has(a!) ? 0 : 1;
    const other = law.coordinates[1 - at]!;
    const factor = law.factors[1 - at]!;
    if (factor !== 0 && columns[other]! >= 0)
      known.set(other, (law.least - law.factors[at]! * known.get(law.coordinates[at]!)!) / factor);
  }
  const given = new Set(known.keys());
  for (const law of rig.couplings)
    if (law.type === "table") {
      if (law.while || law.engaged || law.oneWay || !given.has(law.leader)) return null;
      given.add(law.follower);
    }
  const step = new Float64Array(freedoms.length);
  for (const [index, { coordinate, scale }] of freedoms.entries()) {
    if (!given.has(coordinate)) return null;
    const value = known.get(coordinate);
    if (value !== undefined) {
      if (!Number.isFinite(value)) return null;
      step[index] = (value - initial.values[coordinate]!) / scale;
    }
  }
  // movePose evaluates each follower from the actual table at the
  // destination. Its initial slope need not hold across the step.
  const pose = movePose(problem, start.pose, step);
  const state = readState(problem, pose, undefined, true);
  return !state.findings.length && state.misses.every(({ most }) => most <= SETTLED)
    ? state : null;
}

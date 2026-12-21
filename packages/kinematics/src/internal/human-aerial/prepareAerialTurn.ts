import {
  AutoMovieGeometryFilmToleranceOperations as Tolerance,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometrySolidVector as Solid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple as Triple,
  IAutoMovieMotionHumanFlight as Flight,
  IAutoMovieQuaternion as Rotation,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { aerialMassHistory } from "./aerialMassHistory";
import { integrateAerialTurn } from "./integrateAerialTurn";
import { readAerialTurn } from "./readAerialTurn";

/**
 * Shoot the conserved angular momentum against unwrapped touchdown angles.
 * The fixed grid, Newton iteration and backtracking budgets follow c86e551ac2
 * motion-trajectory/integration/MOTION_TRAJECTORY_INTEGRATION_STEP.ts and
 * motion/trajectory/AutoMovieCoreMotionAirborneTakeoff.ts (#3426).
 */
export function prepareAerialTurn(
  history: NonNullable<ReturnType<typeof aerialMassHistory>>,
  turns: Flight.ITurns | { arrival: Rotation },
  entry: Rotation,
  boundaries: readonly number[],
) {
  const axes = Q.prepareAxisAngle({ x: 0, y: 1, z: 0 })("axis" in turns && turns.axis === "sagittal" ? 90 : 0);
  const directions = [{ x: 1, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }, { x: 0, y: 0, z: 1 }]
    .map((v) => Q.rotateVector(axes, v));
  const tau = 2 * Math.PI;
  const target: Triple = [0, 0, 0];
  const arrival = "arrival" in turns ? turns.arrival : entry;
  let relative = Q.multiply(Q.inverse(entry), arrival);
  if ("arrival" in turns) {
    // Express a partial turn in the integrator's Rx Rz Ry chart. At an
    // inversion the root and the centre of mass exchange vertical order.
    const long = Q.rotateVector(relative, { x: 0, y: 1, z: 0 });
    const lateral = Q.rotateVector(relative, { x: 1, y: 0, z: 0 });
    const pitch = Math.atan2(long.z, long.y);
    target[0] = pitch;
    target[1] = -Math.asin(Math.max(-1, Math.min(1, long.x)));
    target[2] = Math.atan2(Math.sin(pitch) * lateral.y - Math.cos(pitch) * lateral.z,
      lateral.x / Math.cos(target[1]));
  } else {
    if (turns.somersaults === "hipFirst") return null;
    target[0] = turns.somersaults * tau;
    target[2] = (turns.twists ?? 0) * tau;
    relative = Q.multiply(
      Q.prepareAxisAngle(directions[0]!)(turns.somersaults * 360),
      Q.prepareAxisAngle(directions[1]!)((turns.twists ?? 0) * 360),
    );
  }
  if (!target.every(Number.isFinite)) return null;
  const table: Parameters<typeof integrateAerialTurn>[0][number][] = [];
  const first = boundaries[0]!, last = boundaries.at(-1)!;
  const duration = last - first;
  for (let i = 1; i < boundaries.length; ++i) {
    const a = boundaries[i - 1]!, b = boundaries[i]!;
    const count = Math.ceil((b - a) * 60);
    if (!(count > 0 && 2 * count + table.length < 0xffff_ffff)) return null;
    for (let j = i === 1 ? 0 : 1; j <= 2 * count; ++j) {
      const time = j === 2 * count ? b : a + (b - a) * (j / (2 * count));
      if (table.length && !(time > table[table.length - 1]!.time)) return null;
      const shape = history(time);
      if (!shape) return null;
      table.push({ time, shape });
    }
  }
  // Simpson integration of I^-1 and I^-1 h supplies the linearized seed.
  const zero = { x: 0, y: 0, z: 0 };
  const sums = [zero, zero, zero, zero];
  for (let i = 0; i + 2 < table.length; i += 2) {
    const h = (table[i + 2]!.time - table[i]!.time) / 6;
    for (let k = 0; k <= 2; ++k) {
      const { shape } = table[i + k]!;
      const weight = k === 1 ? 4 * h : h;
      for (let j = 0; j < 4; ++j)
        sums[j] = V.addScaled(sums[j]!, shape.solve(directions[j] ?? shape.relative), weight);
    }
  }
  const triple = (v: Vector): Triple => [v.x, v.y, v.z];
  const goal = V.addScaled(V.addScaled(V.scale(directions[0]!, target[0]), directions[1]!, target[2]),
    directions[2]!, target[1]);
  // Coordinate order of the terminal chart is pitch, tilt, twist.
  const seed = Solid.solve3(triple(sums[0]!), triple(sums[1]!), triple(sums[2]!), triple(V.add(goal, sums[3]!)));
  if (!seed || !(duration > 0)) return null;
  function trial(values: Triple) {
    const momentum = directions.reduce((v, axis, i) => V.addScaled(v, axis, values[i]!), zero);
    const result = integrateAerialTurn(table, axes, directions, momentum);
    const residual: Triple = [result.pitch - target[0], result.tilt - target[1], result.twist - target[2]];
    return { ...result, values, residual, error: Math.hypot(...residual) };
  }
  // A partial turn can begin near a singular shooting direction. Try the
  // pitch/twist plane without the transverse component of the linear seed,
  // then Ceres 70d6efc7c7 Levenberg-Marquardt damping on the normal equations
  // when undamped Newton stalls near a Jacobian fold. All solves reuse the
  // same mass table and the same touchdown tests.
  const solved = shoot(seed);
  if (solved || !("arrival" in turns)) return solved;
  return (seed[2] ? shoot([seed[0], seed[1], 0]) : null) ?? damped(seed);
  function damped(initial: Triple) {
    let current = trial(initial);
    let lambda = 1e-2;
    const dot = (u: readonly number[], v: readonly number[]) => u[0]! * v[0]! + u[1]! * v[1]! + u[2]! * v[2]!;
    for (let n = 0; n <= 30; ++n) {
      if (!Number.isFinite(current.error)) return null;
      const terminal = current.records[current.records.length - 1]!;
      if (current.error <= Tolerance.FILM_REFINEMENT_ANGLE * Q.DEG2RAD &&
          V.distance(Q.rotateVector(terminal.q, terminal.centre),
            Q.rotateVector(relative, terminal.centre)) <= Tolerance.FILM_REFINEMENT)
        return readAerialTurn(current.records, entry, arrival);
      if (n === 30) return null;
      const [a, b, c] = current.jacobian;
      const g: Triple = [dot(a!, current.residual), dot(b!, current.residual), dot(c!, current.residual)];
      const d0 = Math.max(1e-12, dot(a!, a!));
      const d1 = Math.max(1e-12, dot(b!, b!));
      const d2 = Math.max(1e-12, dot(c!, c!));
      const m01 = dot(a!, b!), m02 = dot(a!, c!), m12 = dot(b!, c!);
      let accepted = false;
      for (let k = 0; k < 12; ++k) {
        const step = Solid.solve3(
          [d0 * (1 + lambda), m01, m02],
          [m01, d1 * (1 + lambda), m12],
          [m02, m12, d2 * (1 + lambda)],
          g,
        );
        if (step) {
          const next = trial([current.values[0] - step[0], current.values[1] - step[1],
            current.values[2] - step[2]]);
          if (next.error < current.error) {
            current = next;
            lambda = Math.max(1e-7, lambda / 3);
            accepted = true;
            break;
          }
        }
        lambda *= 4;
      }
      if (!accepted) return null;
    }
    return null;
  }
  function shoot(initial: Triple) {
    let current = trial(initial);
    for (let n = 0; n <= 12; ++n) {
      if (!Number.isFinite(current.error)) return null;
      const terminal = current.records[current.records.length - 1]!;
      if (current.error <= Tolerance.FILM_REFINEMENT_ANGLE * Q.DEG2RAD &&
          V.distance(Q.rotateVector(terminal.q, terminal.centre),
            Q.rotateVector(relative, terminal.centre)) <= Tolerance.FILM_REFINEMENT)
        return readAerialTurn(current.records, entry, arrival);
      const [a, b, c] = current.jacobian;
      const change = Solid.solve3(a!, b!, c!, current.residual);
      if (!change || n === 12) return null;
      let improved = false;
      for (let k = 0, step = 1; k <= 10; ++k, step /= 2) {
        const next = trial([current.values[0] - step * change[0], current.values[1] - step * change[1],
          current.values[2] - step * change[2]]);
        if (next.error < current.error) {
          current = next;
          improved = true;
          break;
        }
      }
      if (!improved) return null;
    }
    return null;
  }
}

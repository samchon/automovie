import {
  AutoMovieGeometryKinematicsOperations as K,
  AutoMovieGeometryMath as Math3,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometrySolidVector as Solid,
  AutoMovieGeometryFilmToleranceOperations as Tolerance,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieMotionHumanFlight as Flight,
  IAutoMovieQuaternion as Rotation,
  AutoMovieVector3Tuple as Triple,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { aerialMassHistory } from "./aerialMassHistory";
import { integrateAerialTurn } from "./integrateAerialTurn";
import { readAerialTurn } from "./readAerialTurn";

/**
 * Shoot the conserved angular momentum against unwrapped touchdown angles
 * using Geometry's Ceres-backed projected LM solver and `integrateAerialTurn`'s
 * analytic shooting tangents.
 */
export function prepareAerialTurn(
  history: NonNullable<ReturnType<typeof aerialMassHistory>>,
  turns: Flight.ITurns | { arrival: Rotation },
  entry: Rotation,
  boundaries: readonly number[],
) {
  const axes = Q.prepareAxisAngle({ x: 0, y: 1, z: 0 })(
    "axis" in turns && turns.axis === "sagittal" ? 90 : 0,
  );
  const directions = [
    { x: 1, y: 0, z: 0 },
    { x: 0, y: 1, z: 0 },
    { x: 0, y: 0, z: 1 },
  ].map((v) => Q.rotateVector(axes, v));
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
    target[2] = Math.atan2(
      Math.sin(pitch) * lateral.y - Math.cos(pitch) * lateral.z,
      lateral.x / Math.cos(target[1]),
    );
  } else {
    if (turns.somersaults === "hipFirst") return null;
    target[0] = turns.somersaults * tau;
    target[2] = (turns.twists ?? 0) * tau;
    relative = Q.multiply(
      Q.prepareAxisAngle(directions[0]!)(turns.somersaults * 360),
      Q.prepareAxisAngle(directions[1]!)((turns.twists ?? 0) * 360),
    );
  }
  // Detects arithmetic overflow in target Euler chart near polar gimbal lock.
  if (target.some((v) => Math3.overflowsBinary64(v))) return null;
  const table: Parameters<typeof integrateAerialTurn>[0][number][] = [];
  const first = boundaries[0]!;
  const last = boundaries.at(-1)!;
  const duration = last - first;
  for (let i = 1; i < boundaries.length; ++i) {
    const a = boundaries[i - 1]!;
    const b = boundaries[i]!;
    const count = Math.ceil((b - a) * 60);
    if (count <= 0 || 2 * count + table.length >= 0xffff_ffff) return null;
    for (let j = i === 1 ? 0 : 1; j <= 2 * count; ++j) {
      const time = j === 2 * count ? b : a + (b - a) * (j / (2 * count));
      if (table.length && time <= table[table.length - 1]!.time) return null;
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
        sums[j] = V.addScaled(
          sums[j]!,
          shape.solve(directions[j] ?? shape.relative),
          weight,
        );
    }
  }
  const triple = (v: Vector): Triple => [v.x, v.y, v.z];
  const goal = V.addScaled(
    V.addScaled(V.scale(directions[0]!, target[0]), directions[1]!, target[2]),
    directions[2]!,
    target[1],
  );
  // Coordinate order of the terminal chart is pitch, tilt, twist.
  const seed = Solid.solve3(
    triple(sums[0]!),
    triple(sums[1]!),
    triple(sums[2]!),
    triple(V.add(goal, sums[3]!)),
  );
  if (!seed || duration <= 0) return null;

  const angleTol: number = Tolerance.FILM_REFINEMENT_ANGLE * Q.DEG2RAD;
  const descend = K.prepareDescendDigitTasks(3, (v) => [v[0]!, v[1]!, v[2]!]);

  function trial(values: readonly number[]) {
    const momentum = directions.reduce(
      (v, axis, i) => V.addScaled(v, axis, values[i]!),
      zero,
    );
    const result = integrateAerialTurn(table, axes, directions, momentum);
    const residual: Triple = [
      result.pitch - target[0],
      result.tilt - target[1],
      result.twist - target[2],
    ];
    return { ...result, values, residual, error: Math.hypot(...residual) };
  }

  function admits(cand: ReturnType<typeof trial>): boolean {
    if (Math3.overflowsBinary64(cand.error) || cand.error > angleTol)
      return false;
    const terminal = cand.records[cand.records.length - 1]!;
    return (
      V.distance(
        Q.rotateVector(terminal.q, terminal.centre),
        Q.rotateVector(relative, terminal.centre),
      ) <= Tolerance.FILM_REFINEMENT
    );
  }

  // Try the linearized seed first; for partial arrival turns near a Jacobian
  // fold, also allow the zero-transverse seed in the pitch/twist plane.
  const seeds: Triple[] =
    "arrival" in turns && seed[2] !== 0
      ? [seed, [seed[0], seed[1], 0]]
      : [seed];

  for (const initial of seeds) {
    let lastTrial: ReturnType<typeof trial> | undefined;
    const matchesLast = (x: readonly number[]): boolean =>
      lastTrial !== undefined &&
      lastTrial.values[0] === x[0] &&
      lastTrial.values[1] === x[1] &&
      lastTrial.values[2] === x[2];
    const solved = descend({
      start: initial,
      prepare(x, _needJacobian, isNewPoint) {
        if (!isNewPoint && matchesLast(x)) return;
        lastTrial = trial([x[0]!, x[1]!, x[2]!]);
      },
      read(x) {
        const t = matchesLast(x) ? lastTrial! : trial([x[0]!, x[1]!, x[2]!]);
        lastTrial = t;
        const [c0, c1, c2] = t.jacobian;
        return {
          primary: [...t.residual],
          secondary: [],
          // `integrateAerialTurn` returns columns [d/dL0, d/dL1, d/dL2]; transpose to rows.
          jacobian: () => [
            [c0![0], c1![0], c2![0]],
            [c0![1], c1![1], c2![1]],
            [c0![2], c1![2], c2![2]],
          ],
        };
      },
      admitted() {
        return lastTrial !== undefined && admits(lastTrial);
      },
      tolerance: () => angleTol,
      initialRadius: 100,
      minDiagonal: 1e-12,
      maxIterations: 150,
      skipFinalJacobian: true,
    });
    const terminal = matchesLast(solved.values)
      ? lastTrial!
      : trial(solved.values);
    if (admits(terminal)) {
      return readAerialTurn(terminal.records, entry, arrival);
    }
  }
  return null;
}

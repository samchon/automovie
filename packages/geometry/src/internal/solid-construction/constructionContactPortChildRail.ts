import type { IAutoMovieQuadraticRow } from "@automovie/interface";

import { AutoMovieGeometryMath } from "../../math/algebra/AutoMovieGeometryMath";
import * as AutoMovieGeometryBinary64Operations from "../../operations/AutoMovieGeometryBinary64Operations";
import * as AutoMovieGeometryConstructionPortOperations from "../../operations/AutoMovieGeometryConstructionPortOperations";
import { CONSTRUCTION_CONTACT_PORT_TURN } from "./CONSTRUCTION_CONTACT_PORT_TURN";
import type { ConstructionContactPortPoint } from "./ConstructionContactPortPoint";

const powBinary64 = AutoMovieGeometryBinary64Operations.powBinary64;
const periodicConstructionPortField = AutoMovieGeometryConstructionPortOperations.periodicConstructionPortField;

export function constructionContactPortChildRail(
  points: readonly ConstructionContactPortPoint[],
  first: number,
  clearance: number,
): number[] | null {
  const count: number = Math.min(128, points.length);
  const step: number = CONSTRUCTION_CONTACT_PORT_TURN / count;
  const reach: number[] = Array.from({ length: count }, (_, j): number => {
    let distance: number = Infinity;
    let nearest: number = -Infinity;
    let furthest: number = -Infinity;
    for (const p of points) {
      const difference: number = p.phi - j * step;
      const angle: number = Math.abs(
        Math.atan2(Math.sin(difference), Math.cos(difference)),
      );
      if (angle < distance) [distance, nearest] = [angle, p.s - first];
      if (angle <= 1.1 * step) furthest = Math.max(furthest, p.s - first);
    }
    return furthest === -Infinity ? nearest : furthest;
  });
  const extent: number[] = reach.map(
    (value: number, k: number): number =>
      (2 * value + reach[(k + count - 1) % count]! + reach[(k + 1) % count]!) /
        4 +
      clearance,
  );
  // Penalize squared bending of a low-order periodic field that encloses
  // every control. Uniform samples make the Fourier objective diagonal.
  const modes: number = Math.min(8, Math.floor((count - 1) / 2));
  const frequencies: number[] = Array.from(
    { length: modes },
    (_, k): number => k + 1,
  );
  const values: number[][] = extent.map((_, j): number[] => [
    1,
    ...frequencies.map((n: number): number => Math.cos(n * j * step)),
    ...frequencies.map((n: number): number => Math.sin(n * j * step)),
  ]);
  const indices: number[] = Array.from(
    { length: 2 * modes + 1 },
    (_, i): number => i,
  );
  const fit = AutoMovieGeometryMath.solveQuadraticProgram({
    diagonal: [
      1,
      ...[...frequencies, ...frequencies].map(
        (n: number): number => 0.5 + 0.003 * powBinary64(n, 4),
      ),
    ],
    linear: indices.map(
      (i: number): number =>
        -extent.reduce(
          (sum, value, j): number => sum + (value * values[j]![i]!) / count,
          0,
        ),
    ),
    rows: values.map(
      (weights, j): IAutoMovieQuadraticRow => ({
        indices,
        weights,
        lower: extent[j]!,
        upper: null,
      }),
    ),
  });
  if (fit.status !== 1 || fit.maximumViolation > 1e-6) return null;
  const rail: number[] = values.map((weights: number[]): number =>
    weights.reduce(
      (sum, weight, i): number => sum + weight * fit.primal[i]!,
      0,
    ),
  );
  const field = periodicConstructionPortField(rail);
  return field.bounds[0] > 0 &&
    points.every((p: ConstructionContactPortPoint): boolean => first + field.at(p.phi)[0] > p.s)
    ? rail
    : null;
}

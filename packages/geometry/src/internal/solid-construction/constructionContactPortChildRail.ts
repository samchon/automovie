import type { IAutoMovieQuadraticRow } from "@automovie/interface";

import { AutoMovieGeometryMath } from "../../math/algebra/AutoMovieGeometryMath";
import * as AutoMovieGeometryBinary64Operations from "../../operations/AutoMovieGeometryBinary64Operations";
import * as AutoMovieGeometryConstructionPortOperations from "../../operations/AutoMovieGeometryConstructionPortOperations";
import { CONSTRUCTION_CONTACT_PORT_TURN } from "./CONSTRUCTION_CONTACT_PORT_TURN";
import type { ConstructionContactPortPoint } from "./ConstructionContactPortPoint";
import {
  atan2Binary64,
  cosBinary64,
  sinBinary64,
} from "../binary64/binary64Operations";

const powBinary64 = AutoMovieGeometryBinary64Operations.powBinary64;
const periodicConstructionPortField = AutoMovieGeometryConstructionPortOperations.periodicConstructionPortField;

/**
 * The highest frequency of the rail, chosen: a rail with eight waves round the
 * child follows any smooth contact, and a finer wave would only follow the noise
 * of the traced points.
 */
const MODES: number = 8;

/** Samples round the rail, sixteen to each wave of the highest frequency. */
const SAMPLES: number = 16 * MODES;

/**
 * How far a contact point counts for a sample, in steps. One step gives each point
 * to the samples on both of its sides; the tenth above it is chosen, so that
 * rounding leaves none out.
 */
const REACH: number = 1.1;

/**
 * Weight of the squared bending against the squared distance, chosen: the two
 * balance between the third and the fourth wave, so a rail keeps its oval and its
 * three-sided form and evens out what is finer.
 */
const BENDING: number = 0.003;

/** Greatest distance by which a rail may miss a control, millimetres. */
const TOLERANCE: number = 1e-6;

/**
 * Lay a smooth closed rail on the child outside every contact point, by the
 * clearance. Without one that clears them all the answer is null.
 */
export function constructionContactPortChildRail(
  points: readonly ConstructionContactPortPoint[],
  first: number,
  clearance: number,
): number[] | null {
  const count: number = Math.min(SAMPLES, points.length);
  const step: number = CONSTRUCTION_CONTACT_PORT_TURN / count;
  const reach: number[] = Array.from({ length: count }, (_, j): number => {
    let distance: number = Infinity;
    let nearest: number = -Infinity;
    let furthest: number = -Infinity;
    for (const p of points) {
      const difference: number = p.phi - j * step;
      const angle: number = Math.abs(
        atan2Binary64(sinBinary64(difference), cosBinary64(difference)),
      );
      if (angle < distance) [distance, nearest] = [angle, p.s - first];
      if (angle <= REACH * step) furthest = Math.max(furthest, p.s - first);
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
  const modes: number = Math.min(MODES, Math.floor((count - 1) / 2));
  const frequencies: number[] = Array.from(
    { length: modes },
    (_, k): number => k + 1,
  );
  const values: number[][] = extent.map((_, j): number[] => [
    1,
    ...frequencies.map((n: number): number => cosBinary64(n * j * step)),
    ...frequencies.map((n: number): number => sinBinary64(n * j * step)),
  ]);
  const indices: number[] = Array.from(
    { length: 2 * modes + 1 },
    (_, i): number => i,
  );
  const fit = AutoMovieGeometryMath.solveQuadraticProgram({
    diagonal: [
      1,
      ...[...frequencies, ...frequencies].map(
        (n: number): number => 0.5 + BENDING * powBinary64(n, 4),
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
  if (fit.status !== 1 || fit.maximumViolation > TOLERANCE) return null;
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

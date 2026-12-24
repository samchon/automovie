import type { IAutoMovieRigMass } from "@automovie/interface";

import type { IReadingReport } from "./IReadingReport";
import { ROUNDING } from "./ROUNDING";
import type { ReadingPath } from "./ReadingPath";
import { addFinding } from "./addFinding";
import { checkNumber } from "./checkNumber";
import { leastPrincipalValue } from "./leastPrincipalValue";

/** Moments and products of what is gathered in one point. */
const NOTHING = {
  moments: { x: 0, y: 0, z: 0 },
  products: { x: 0, y: 0, z: 0 },
} as const;

/**
 * Test whether some matter can have this mass and this inertia. Where none can, the link is
 * read as a point of this mass.
 *
 * No principal moment exceeds the sum of the two others exactly when half the trace times
 * the unit matrix, less the inertia, has no negative principal value. A factorization
 * without exchange of rows decides that, with no iteration for the principal moments.
 *
 * @reference Drake a09e1934 `multibody/tree/rotational_inertia.cc` lines 185-216 (BSD-3-Clause), the rule and its rounding.
 */
export function checkRigMass(
  report: IReadingReport,
  segments: ReadingPath,
  declared: IAutoMovieRigMass,
): void {
  const { mass, moments, products } = declared;
  const remedy = {
    at: segments,
    to: { ...declared, ...NOTHING },
    note: "Its mass is read as gathered in its centre.",
  };
  if (
    checkNumber(report, [...segments, "mass"], mass, { least: 0, unit: "kg" }) ===
    false
  )
    return;
  const inertia: readonly number[] = [
    moments.x,
    moments.y,
    moments.z,
    products.x,
    products.y,
    products.z,
  ];
  if (mass === 0 && inertia.some((entry: number): boolean => entry !== 0)) {
    addFinding(report, {
      kind: "range",
      segments: [...segments, "moments"],
      value: inertia,
      expected: "Moments and products of 0 for a mass of 0",
      reason: "The link has an inertia without a mass.",
      fix: "State the mass, or an inertia of 0.",
      remedy,
    });
    return;
  }
  const half: number = (moments.x + moments.y + moments.z) / 2;
  const [xx, yy, zz] = [half - moments.x, half - moments.y, half - moments.z];
  const [yz, zx, xy] = [-products.x, -products.y, -products.z];
  const slack: number = ROUNDING * Math.max(1, half);
  const first: number = xx + slack;
  const second: number = yy + slack - (xy * xy) / first;
  const cross: number = yz - (xy * zx) / first;
  const third: number = zz + slack -
    (zx *
    zx) / first -
    (cross *
    cross) / second;
  if (first > 0 && second > 0 && third > 0) return;
  const miss: number = -2 * leastPrincipalValue([xx, yy, zz, yz, zx, xy]);
  addFinding(report, {
    kind: "range",
    segments: [...segments, "moments"],
    value: inertia,
    expected: "No principal moment above the sum of the two others",
    reason: `One principal moment exceeds the sum of the two others by ${miss} kg m².`,
    fix: "Compute the inertia of the link's matter about its centre of mass.",
    remedy,
  });
}

import { AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";
import type { IAutoMovieRigMass } from "@automovie/interface";
import { AutoMoviePhysicsLinkInertia } from "@automovie/physics";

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
 * Physics decides which inertia is possible. The principal moments are only measured for one that is not.
 */
export function checkRigMass(
  report: AutoMovieGeometryRigReadingOperations.IReadingReport,
  segments: AutoMovieGeometryRigReadingOperations.ReadingPath,
  declared: IAutoMovieRigMass,
): void {
  const { mass, moments, products } = declared;
  const remedy = {
    at: segments,
    to: { ...declared, ...NOTHING },
    note: "Its mass is read as gathered in its centre.",
  };
  if (
    AutoMovieGeometryRigReadingOperations.checkNumber(report, [...segments, "mass"], mass, { least: 0, unit: "kg" }) ===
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
    AutoMovieGeometryRigReadingOperations.addFinding(report, {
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
  if (AutoMoviePhysicsLinkInertia.isRigid(declared)) return;
  // Half the trace times the unit matrix, less the inertia, has half of what each principal moment lacks to the sum
  // of the two others. A moment below 0 also puts the greatest one above that sum. Units of the largest component
  // keep the trace from an overflow.
  const scale: number = Math.max(...inertia.map(Math.abs));
  const [x, y, z, yz, zx, xy] = inertia.map((entry) => entry / scale) as [number, number, number, number, number, number];
  const half: number = (x + y + z) / 2;
  const miss: number = -2 * leastPrincipalValue([half - x, half - y, half - z, -yz, -zx, -xy]) * scale;
  AutoMovieGeometryRigReadingOperations.addFinding(report, {
    kind: "range",
    segments: [...segments, "moments"],
    value: inertia,
    expected: "No principal moment above the sum of the two others",
    reason: `One principal moment exceeds the sum of the two others by ${miss} kg m².`,
    fix: "Compute the inertia of the link's matter about its centre of mass.",
    remedy,
  });
}

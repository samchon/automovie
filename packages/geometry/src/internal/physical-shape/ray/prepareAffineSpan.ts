import type { IAutoMovieVector3 } from "@automovie/interface";

import { finiteBinary64Grid } from "../../binary64/finiteBinary64Grid";
import { roundMotionKeyFraction } from "../../exact-polynomials/motionKeyFraction/roundMotionKeyFraction";
import { compareSeparationGaps } from "../../shape-separation/compareSeparationGaps";
import { ZERO } from "../../vectors/vector3/ZERO";
import { normalize } from "../../vectors/vector3/normalize";
import { encloseSweptBall } from "./encloseSweptBall";
import type { INearRay } from "./INearRay";
import type { IPhysicalShapeRaySpan } from "./IPhysicalShapeRaySpan";
import type { IRayLine } from "./IRayLine";
import { missesBall } from "./missesBall";
import { spanEndpointCylinder } from "./spanEndpointCylinder";
import { spanSphere } from "./spanSphere";

/**
 * Inverse-scale the original line and the capsule's two centres together.
 * Multiplying by the common denominator avoids a rounded meridian basis,
 * including when a reciprocal radius would overflow. A line that is certain to miss
 * the ball around the solid needs no integer.
 */
export function prepareAffineSpan(
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
  radii: IAutoMovieVector3,
) {
  const g: bigint[] = finiteBinary64Grid([
    a.x, a.y, a.z, b.x, b.y, b.z, radii.x, radii.y, radii.z, 1,
  ]);
  const weights: bigint[] = [g[7]! * g[8]!, g[8]! * g[6]!, g[6]! * g[7]!];
  const volume: bigint = g[6]! * weights[0]!;
  const axis: bigint[] = weights.map((weight, i) => weight * (g[i + 3]! - g[i]!));
  const point: boolean = axis.every((v) => v === 0n);
  // The greatest radius bounds the solid in every direction.
  const around = encloseSweptBall(a, b, Math.max(radii.x, radii.y, radii.z));
  return (
    from: IAutoMovieVector3, along: IAutoMovieVector3,
    reach: number = Infinity, _refine?: boolean, line?: IRayLine,
  ): IPhysicalShapeRaySpan | undefined => {
    const near: INearRay | undefined = line ? line.near : { from, along, fromError: 0, alongError: 0 };
    if (near && missesBall(near, around.centre, around.radius)) return undefined;
    const raw = line?.grid() ??
      finiteBinary64Grid([from.x, from.y, from.z, along.x, along.y, along.z, 1]);
    const ray: bigint[] = [];
    for (let i: number = 0; i < 3; ++i) {
      ray[i] = (raw[i]! * g[9]! - g[i]! * raw[6]!) * weights[i]!;
      ray[3 + i] = raw[3 + i]! * g[9]! * weights[i]!;
    }
    ray[6] = raw[6]! * volume;
    let best = unitBall(ray);
    if (!point) {
      const end: bigint[] = axis.map((v) => v * raw[6]!);
      const second: bigint[] = ray.slice();
      for (let i: number = 0; i < 3; ++i) second[i] = second[i]! - end[i]!;
      merge(unitBall(second));
      // The flat disks are contained in the endpoint balls. On an exact
      // seam tie retain the ball's radial normal instead of a disk normal.
      merge(spanEndpointCylinder(ZERO, ZERO, ZERO, ZERO, ZERO, 1, Infinity,
        [0n, 0n, 0n, ...end, ...ray]));
    }
    if (!best) return undefined;
    if (reach !== Infinity) {
      const [limit, unit] = finiteBinary64Grid([reach, 1]);
      if (compareSeparationGaps(best.entry!, {
        squared: 0n, radius: -limit!, denominator: unit!, scale: 0,
      }) > 0) return undefined;
    }
    // Apply the inverse transpose and remove the common scale before rounding.
    const n = best.normal;
    const parts = finiteBinary64Grid([n.x, n.y, n.z]).map((v, i) => v * weights[i]!);
    const largest = parts.reduce((m, v) => v > m ? v : -v > m ? -v : m, 0n);
    const component = (i: number): number =>
      roundMotionKeyFraction({ numerator: parts[i]!, denominator: largest });
    return { ...best, normal: normalize({ x: component(0), y: component(1), z: component(2) }) };

    function merge(other: IPhysicalShapeRaySpan | undefined): void {
      if (!other) return;
      if (!best) {
        best = other;
        return;
      }
      const first = compareSeparationGaps(other.entry!, best.entry!) < 0 ? other : best;
      const behind: boolean = (other.behind === true || other.leave < 0) &&
        (best.behind === true || best.leave < 0);
      best = { ...first, behind, leave: Math.max(other.leave, best.leave) };
    }
  };
}

/** The span of an exact line in the unit ball about the origin. */
function unitBall(ray: readonly bigint[]): IPhysicalShapeRaySpan | undefined {
  return spanSphere(ZERO, ZERO, ZERO, 1, Infinity, true, { near: undefined, grid: () => ray });
}

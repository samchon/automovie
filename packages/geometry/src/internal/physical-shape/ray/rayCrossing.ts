import type { IAutoMovieVector3 } from "@automovie/interface";

import { finiteBinary64Grid } from "../../binary64/finiteBinary64Grid";
import { integerSqrt } from "../../exact-polynomials/motionKeyFraction/integerSqrt";
import type { ISeparationGap } from "../../shape-separation/ISeparationGap";
import { compareSeparationGaps } from "../../shape-separation/compareSeparationGaps";
import { component } from "../../vectors/vector3/component";
import { roundRayRoot } from "./roundRayRoot";

/**
 * Place an exact crossing on the original line. The signed parameter is
 * in units of the supplied direction. The surface reader uses negative
 * parameters on an inward line, the ray reader uses positive travel.
 * The point takes a root for each coordinate and is placed on its first reading.
 */
export function rayCrossing(
  from: IAutoMovieVector3,
  direction: IAutoMovieVector3,
  entry: ISeparationGap,
  reach: number,
  inward: boolean,
): { distance: number; readonly point: IAutoMovieVector3 } | undefined {
  const g: bigint[] = finiteBinary64Grid([
    from.x, from.y, from.z, direction.x, direction.y, direction.z, 1,
    reach === Infinity ? 0 : reach,
  ]);
  const unit: bigint = g[6]!;
  const square: bigint = g[3]! * g[3]! + g[4]! * g[4]! + g[5]! * g[5]!;
  const sign: number = compareSeparationGaps(entry, {
    squared: 0n, radius: 0n, denominator: 1n, scale: 0,
  });
  if (inward && sign > 0) return undefined;
  if (sign === 0 || (!inward && sign < 0))
    return { distance: 0, point: { x: from.x, y: from.y, z: from.z } };
  // Compare the parameter with reach / |direction| before taking either root.
  if (reach !== Infinity && compareSeparationGaps(entry, {
    squared: g[7]! * g[7]! * square, radius: 0n, denominator: square, scale: 0,
  }) > 0) return undefined;
  // An axis ray has exact unit speed. Otherwise keep at least 64 fractional
  // bits of the direction norm, including when its magnitude exceeds binary64.
  const speed: bigint = square === unit * unit ? unit : integerSqrt(square << 128n);
  const distance: number = Math.abs(roundRayRoot({
    ...entry,
    squared: entry.squared * speed * speed,
    radius: entry.radius * speed,
    denominator: entry.denominator * (square === unit * unit ? unit : unit << 64n),
  }));
  // The caller may move its start before it reads the point.
  const start: IAutoMovieVector3 = { x: from.x, y: from.y, z: from.z };
  let point: IAutoMovieVector3 | undefined;
  return {
    distance,
    get point(): IAutoMovieVector3 {
      return (point ??= { x: place(0), y: place(1), z: place(2) });
    },
  };

  function place(i: number): number {
    const rate: bigint = g[i + 3]!;
    if (rate === 0n) return component(start, i);
    return roundRayRoot({
      squared: entry.squared * rate * rate,
      radius: entry.radius * rate - g[i]! * entry.denominator,
      denominator: entry.denominator * unit,
      interior: (rate < 0n) !== (entry.interior === true),
      scale: 0,
    });
  }
}

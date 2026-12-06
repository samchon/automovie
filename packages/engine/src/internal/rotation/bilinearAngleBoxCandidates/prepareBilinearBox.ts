import type { IAutoMovieAngleRange } from "@automovie/interface";

import type { IBilinearBoundary } from "./IBilinearBoundary";
import type { IBilinearFamilyReader } from "./IBilinearFamilyReader";
import type { IBilinearLift } from "./IBilinearLift";
import type { IPreparedBilinearAngleBoxCandidates } from "./IPreparedBilinearAngleBoxCandidates";
import { RAD2DEG } from "../quaternion/RAD2DEG";
import { appendBilinearPair } from "./appendBilinearPair";
import { bilinearBoundaries } from "./bilinearBoundaries";
import { prepareBilinearFamily } from "./prepareBilinearFamily";
import { prepareBilinearLift } from "./prepareBilinearLift";

/**
 * The enumeration on one box, read for each matrix and reference.
 */
export function prepareBilinearBox(
  ranges: readonly [IAutoMovieAngleRange, IAutoMovieAngleRange],
): IPreparedBilinearAngleBoxCandidates["fromScalarsFlat"] {
  const xEnds: readonly IBilinearBoundary[] = bilinearBoundaries(ranges[0]);
  const yEnds: readonly IBilinearBoundary[] = bilinearBoundaries(ranges[1]);
  const liftX: (anchor: number) => IBilinearLift = prepareBilinearLift(ranges[0]);
  const liftY: (anchor: number) => IBilinearLift = prepareBilinearLift(ranges[1]);
  const rotated: IBilinearFamilyReader = prepareBilinearFamily(ranges, 1);
  const reflected: IBilinearFamilyReader = prepareBilinearFamily(ranges, -1);
  return (
    m00: number,
    m01: number,
    m10: number,
    m11: number,
    referenceX: number,
    referenceY: number,
  ): number[] | null => {
    const anchorX: number = Math.max(
      ranges[0].min,
      Math.min(ranges[0].max, referenceX),
    );
    const anchorY: number = Math.max(
      ranges[1].min,
      Math.min(ranges[1].max, referenceY),
    );
    const x: IBilinearLift = liftX(anchorX);
    const y: IBilinearLift = liftY(anchorY);
    const points: number[] = [];
    let representable: boolean = appendBilinearPair(points, x(anchorX), y(anchorY));
    const scale: number = Math.max(
      Math.abs(m00),
      Math.abs(m01),
      Math.abs(m10),
      Math.abs(m11),
    );
    if (scale === 0) return representable ? points : null;
    const a: number = m00 / scale;
    const b: number = m01 / scale;
    const c: number = m10 / scale;
    const d: number = m11 / scale;

    // M=R(alpha) diag(s,t) R(beta)^T with s>=|t| gives
    // (a+d,c-b)=(s+t)(cos(alpha-beta),sin(alpha-beta)) and
    // (a-d,c+b)=(s-t)(cos(alpha+beta),sin(alpha+beta)).
    // Thus the two phases give the top pair without squaring M's condition.
    const rotationPhase: number = Math.atan2(c - b, a + d);
    const reflectionPhase: number = Math.atan2(c + b, a - d);
    representable =
      appendBilinearPair(
        points,
        x((rotationPhase + reflectionPhase) * RAD2DEG),
        y((reflectionPhase - rotationPhase) * RAD2DEG),
      ) && representable;
    for (const first of xEnds)
      for (const second of yEnds)
        representable =
          appendBilinearPair(points, x(first.angle), y(second.angle)) && representable;

    // A fixed boundary leaves A*cos(variable/2)+B*sin(variable/2).
    // All absolute maxima have atan2(B,A)+k*pi as their half angle.
    for (const { angle, cosine, sine } of xEnds) {
      const A: number = a * cosine + c * sine;
      const B: number = b * cosine + d * sine;
      if (A !== 0 || B !== 0)
        representable =
          appendBilinearPair(points, x(angle), y(2 * Math.atan2(B, A) * RAD2DEG)) &&
          representable;
      representable = appendBilinearPair(points, x(angle), y(anchorY)) && representable;
    }
    for (const { angle, cosine, sine } of yEnds) {
      const A: number = a * cosine + b * sine;
      const B: number = c * cosine + d * sine;
      if (A !== 0 || B !== 0)
        representable =
          appendBilinearPair(points, x(2 * Math.atan2(B, A) * RAD2DEG), y(angle)) &&
          representable;
      representable = appendBilinearPair(points, x(anchorX), y(angle)) && representable;
    }
    for (const line of [
      rotated(anchorX, anchorY, rotationPhase),
      reflected(anchorX, anchorY, reflectionPhase),
    ])
      if (line === null) representable = false;
      else
        for (const point of line)
          representable =
            appendBilinearPair(points, x(point.x), y(point.y)) && representable;
    return representable ? points : null;
  };
}

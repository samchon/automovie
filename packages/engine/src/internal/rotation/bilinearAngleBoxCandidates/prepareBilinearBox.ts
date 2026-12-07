import type { IAutoMovieAngleRange } from "@automovie/interface";

import type { IBilinearBoundary } from "./IBilinearBoundary";
import type { IPreparedBilinearAngleBoxCandidates } from "./IPreparedBilinearAngleBoxCandidates";
import { RAD2DEG } from "../quaternion/RAD2DEG";
import { prepareNearestAngleAlias } from "../rotationOperations/prepareNearestAngleAlias";
import { appendBilinearPair } from "./appendBilinearPair";
import { bilinearBoundaries } from "./bilinearBoundaries";
import { narrowBilinearRange } from "./narrowBilinearRange";

function prepareAxisLift(
  range: IAutoMovieAngleRange,
): (anchor: number, angle: number) => number | null | undefined {
  const min: number = range.min;
  const max: number = range.max;
  const tight: boolean = narrowBilinearRange(range);
  const bounded: boolean =
    Math.abs(min) <= Number.MAX_SAFE_INTEGER &&
    Math.abs(max) <= Number.MAX_SAFE_INTEGER;
  const nearest: (angle: number) => number = prepareNearestAngleAlias(range);
  return (anchor: number, angle: number): number | null | undefined => {
    if (tight && Math.abs(angle) <= 1024) {
      const shifted: number =
        angle + 360 * Math.round((anchor - angle) / 360);
      return shifted >= min && shifted <= max ? shifted : null;
    }
    const turn: number = Math.round((anchor - angle) / 360);
    const shifted: number = angle + 360 * turn;
    if (
      bounded &&
      (Object.is(angle, anchor) || (angle >= min && angle <= max))
    ) {
      if (turn === 0) return shifted;
    } else if (!(Math.floor((max - angle) / 360) <= Number.MAX_SAFE_INTEGER))
      return undefined;
    const value: number = nearest(shifted);
    return value >= min && value <= max ? value : null;
  };
}

/**
 * The enumeration on one box, read for each matrix and reference.
 */
export function prepareBilinearBox(
  ranges: readonly [IAutoMovieAngleRange, IAutoMovieAngleRange],
): IPreparedBilinearAngleBoxCandidates["fromScalarsFlat"] {
  const xMin: number = ranges[0].min;
  const xMax: number = ranges[0].max;
  const yMin: number = ranges[1].min;
  const yMax: number = ranges[1].max;
  const xEnds: readonly IBilinearBoundary[] = bilinearBoundaries(ranges[0]);
  const yEnds: readonly IBilinearBoundary[] = bilinearBoundaries(ranges[1]);
  const liftX: (anchor: number, angle: number) => number | null | undefined =
    prepareAxisLift(ranges[0]);
  const liftY: (anchor: number, angle: number) => number | null | undefined =
    prepareAxisLift(ranges[1]);
  const rotMin: number = xMin - yMax;
  const rotMax: number = xMax - yMin;
  const refMin: number = xMin + yMin;
  const refMax: number = xMax + yMax;

  function appendFamily(
    points: number[],
    sign: 1 | -1,
    minimum: number,
    maximum: number,
    anchorX: number,
    anchorY: number,
    phase: number,
  ): boolean {
    const phaseDegrees: number = 2 * phase * RAD2DEG;
    const first: number = Math.ceil((minimum - phaseDegrees) / 360);
    const last: number = Math.floor((maximum - phaseDegrees) / 360);
    const near: number = (anchorX - sign * anchorY - phaseDegrees) / 360;
    const below: number = Math.floor(near);
    const above: number = Math.ceil(near);
    if (above > Number.MAX_SAFE_INTEGER) return false;
    if (first > last) return true;
    const lowerIndex: number = Math.max(first, Math.min(last, below));
    const upperIndex: number = Math.max(first, Math.min(last, above));
    let ok: boolean = true;
    for (let choice: number = 0; choice < 2; choice++) {
      if (choice === 1 && upperIndex === lowerIndex) continue;
      const rawIndex: number = choice === 0 ? lowerIndex : upperIndex;
      const index: number = rawIndex === 0 ? 0 : rawIndex;
      const intercept: number = phaseDegrees + 360 * index;
      const low: number = Math.max(
        yMin,
        sign === 1 ? xMin - intercept : intercept - xMax,
      );
      const high: number = Math.min(
        yMax,
        sign === 1 ? xMax - intercept : intercept - xMin,
      );
      if (low > high) continue;
      const py: number = Math.max(
        low,
        Math.min(high, (sign * (anchorX - intercept) + anchorY) / 2),
      );
      const px: number = sign * py + intercept;
      ok = appendBilinearPair(points, liftX(anchorX, px), liftY(anchorY, py)) && ok;
    }
    return ok;
  }

  return (
    m00: number,
    m01: number,
    m10: number,
    m11: number,
    referenceX: number,
    referenceY: number,
  ): number[] | null => {
    const anchorX: number = Math.max(xMin, Math.min(xMax, referenceX));
    const anchorY: number = Math.max(yMin, Math.min(yMax, referenceY));
    const points: number[] = [];
    let representable: boolean = appendBilinearPair(
      points,
      liftX(anchorX, anchorX),
      liftY(anchorY, anchorY),
    );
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
        liftX(anchorX, (rotationPhase + reflectionPhase) * RAD2DEG),
        liftY(anchorY, (reflectionPhase - rotationPhase) * RAD2DEG),
      ) && representable;
    for (let i: number = 0; i < xEnds.length; ++i) {
      const firstAngle: number = xEnds[i]!.angle;
      const lx: number | null | undefined = liftX(anchorX, firstAngle);
      for (let j: number = 0; j < yEnds.length; ++j)
        representable =
          appendBilinearPair(points, lx, liftY(anchorY, yEnds[j]!.angle)) &&
          representable;
    }

    // A fixed boundary leaves A*cos(variable/2)+B*sin(variable/2).
    // All absolute maxima have atan2(B,A)+k*pi as their half angle.
    const liftedAnchorY: number | null | undefined = liftY(anchorY, anchorY);
    for (let i: number = 0; i < xEnds.length; ++i) {
      const { angle, cosine, sine }: IBilinearBoundary = xEnds[i]!;
      const lx: number | null | undefined = liftX(anchorX, angle);
      const A: number = a * cosine + c * sine;
      const B: number = b * cosine + d * sine;
      if (A !== 0 || B !== 0)
        representable =
          appendBilinearPair(
            points,
            lx,
            liftY(anchorY, 2 * Math.atan2(B, A) * RAD2DEG),
          ) && representable;
      representable =
        appendBilinearPair(points, lx, liftedAnchorY) && representable;
    }
    const liftedAnchorX: number | null | undefined = liftX(anchorX, anchorX);
    for (let i: number = 0; i < yEnds.length; ++i) {
      const { angle, cosine, sine }: IBilinearBoundary = yEnds[i]!;
      const ly: number | null | undefined = liftY(anchorY, angle);
      const A: number = a * cosine + b * sine;
      const B: number = c * cosine + d * sine;
      if (A !== 0 || B !== 0)
        representable =
          appendBilinearPair(
            points,
            liftX(anchorX, 2 * Math.atan2(B, A) * RAD2DEG),
            ly,
          ) && representable;
      representable =
        appendBilinearPair(points, liftedAnchorX, ly) && representable;
    }
    representable =
      appendFamily(points, 1, rotMin, rotMax, anchorX, anchorY, rotationPhase) &&
      representable;
    representable =
      appendFamily(
        points,
        -1,
        refMin,
        refMax,
        anchorX,
        anchorY,
        reflectionPhase,
      ) && representable;
    return representable ? points : null;
  };
}

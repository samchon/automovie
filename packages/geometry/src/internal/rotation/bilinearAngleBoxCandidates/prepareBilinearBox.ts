import type { IAutoMovieAngleRange } from "@automovie/interface";

import { AutoMovieGeometryMath } from "../../../math/algebra/AutoMovieGeometryMath";
import { AutoMovieGeometryRotationOperations } from "../../../operations/AutoMovieGeometryRotationOperations";
import type { IBilinearBoundary } from "./IBilinearBoundary";
import type { IPreparedBilinearAngleBoxCandidates } from "./IPreparedBilinearAngleBoxCandidates";
import { appendBilinearPair } from "./appendBilinearPair";
import { bilinearBoundaries } from "./bilinearBoundaries";
import { narrowBilinearRange } from "./narrowBilinearRange";

const RAD2DEG = AutoMovieGeometryRotationOperations.RAD2DEG;
const prepareNearestAngleAlias = AutoMovieGeometryMath.prepareNearestAngleAlias;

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
  const tightX: boolean = narrowBilinearRange(ranges[0]);
  const tightY: boolean = narrowBilinearRange(ranges[1]);
  const liftX: (anchor: number, angle: number) => number | null | undefined =
    prepareAxisLift(ranges[0]);
  const liftY: (anchor: number, angle: number) => number | null | undefined =
    prepareAxisLift(ranges[1]);
  const rotMin: number = xMin - yMax;
  const rotMax: number = xMax - yMin;
  const refMin: number = xMin + yMin;
  const refMax: number = xMax + yMax;

  function appendTightPair(
    points: number[],
    a: number | null,
    b: number | null,
  ): void {
    if (a === null || b === null) return;
    for (let offset: number = 0; offset < points.length; offset += 2)
      if (points[offset] === a && points[offset + 1] === b) return;
    points.push(a, b);
  }

  function liftTightX(anchor: number, angle: number): number | null {
    const shifted: number = angle + 360 * Math.round((anchor - angle) / 360);
    return shifted >= xMin && shifted <= xMax ? shifted : null;
  }

  function liftTightY(anchor: number, angle: number): number | null {
    const shifted: number = angle + 360 * Math.round((anchor - angle) / 360);
    return shifted >= yMin && shifted <= yMax ? shifted : null;
  }

  function appendTightFamily(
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
      appendTightPair(
        points,
        Math.abs(px) <= 1024
          ? liftTightX(anchorX, px)
          : (liftX(anchorX, px) ?? null),
        Math.abs(py) <= 1024
          ? liftTightY(anchorY, py)
          : (liftY(anchorY, py) ?? null),
      );
    }
    return true;
  }

  if (tightX && yMin === 0 && yMax === 0) {
    return (
      m00: number,
      _m01: number,
      m10: number,
      _m11: number,
      referenceX: number,
      _referenceY: number,
      into?: number[],
    ): number[] | null => {
      const anchorX: number = Math.max(xMin, Math.min(xMax, referenceX));
      const points: number[] = into ?? [];
      points.length = 0;
      const liftedAnchorX: number | null =
        Math.abs(anchorX) <= 1024 ? anchorX : (liftX(anchorX, anchorX) ?? null);
      appendTightPair(points, liftedAnchorX, 0);
      if (m00 === 0 && m10 === 0) return points;
      appendTightPair(
        points,
        liftTightX(anchorX, 2 * Math.atan2(m10, m00) * RAD2DEG),
        0,
      );
      for (let i: number = 0; i < xEnds.length; ++i)
        appendTightPair(points, liftTightX(anchorX, xEnds[i]!.angle), 0);
      return points;
    };
  }

  if (
    tightX &&
    tightY &&
    xMin < xMax &&
    yMin < yMax &&
    xMax - xMin < 180 &&
    yMax - yMin < 180 &&
    Math.abs(xMin) <= 1024 &&
    Math.abs(xMax) <= 1024 &&
    Math.abs(yMin) <= 1024 &&
    Math.abs(yMax) <= 1024
  ) {
    // Specialized narrow-span 2-DOF box (all anatomical human 2-DOF joints):
    // spans < 180 deg guarantee xMin, xMax, yMin, yMax, anchorX, anchorY lift
    // to themselves without modular shifting, and corners are mutually distinct.
    const x0Cos: number = xEnds[0]!.cosine;
    const x0Sin: number = xEnds[0]!.sine;
    const x1Cos: number = xEnds[1]!.cosine;
    const x1Sin: number = xEnds[1]!.sine;
    const y0Cos: number = yEnds[0]!.cosine;
    const y0Sin: number = yEnds[0]!.sine;
    const y1Cos: number = yEnds[1]!.cosine;
    const y1Sin: number = yEnds[1]!.sine;
    return (
      m00: number,
      m01: number,
      m10: number,
      m11: number,
      referenceX: number,
      referenceY: number,
      into?: number[],
    ): number[] | null => {
      const anchorX: number =
        referenceX < xMin ? xMin : referenceX > xMax ? xMax : referenceX;
      const anchorY: number =
        referenceY < yMin ? yMin : referenceY > yMax ? yMax : referenceY;
      const points: number[] = into ?? [];
      points.length = 0;
      points.push(anchorX, anchorY);
      const scale: number = Math.max(
        Math.abs(m00),
        Math.abs(m01),
        Math.abs(m10),
        Math.abs(m11),
      );
      if (scale === 0) return points;
      const invScale: number = 1 / scale;
      const a: number = m00 * invScale;
      const b: number = m01 * invScale;
      const c: number = m10 * invScale;
      const d: number = m11 * invScale;

      const rotationPhase: number = Math.atan2(c - b, a + d);
      const reflectionPhase: number = Math.atan2(c + b, a - d);
      const svdX: number | null = liftTightX(
        anchorX,
        (rotationPhase + reflectionPhase) * RAD2DEG,
      );
      if (svdX !== null) {
        const svdY: number | null = liftTightY(
          anchorY,
          (reflectionPhase - rotationPhase) * RAD2DEG,
        );
        if (svdY !== null && (svdX !== anchorX || svdY !== anchorY))
          points.push(svdX, svdY);
      }

      // Four mutually distinct corners: only check against existing 1-2 entries.
      const preCornerLen: number = points.length;
      if (
        (xMin !== anchorX || yMin !== anchorY) &&
        (preCornerLen === 2 || xMin !== points[2] || yMin !== points[3])
      )
        points.push(xMin, yMin);
      if (
        (xMin !== anchorX || yMax !== anchorY) &&
        (preCornerLen === 2 || xMin !== points[2] || yMax !== points[3])
      )
        points.push(xMin, yMax);
      if (
        (xMax !== anchorX || yMin !== anchorY) &&
        (preCornerLen === 2 || xMax !== points[2] || yMin !== points[3])
      )
        points.push(xMax, yMin);
      if (
        (xMax !== anchorX || yMax !== anchorY) &&
        (preCornerLen === 2 || xMax !== points[2] || yMax !== points[3])
      )
        points.push(xMax, yMax);

      // x = xMin boundary
      let A: number = a * x0Cos + c * x0Sin;
      let B: number = b * x0Cos + d * x0Sin;
      if (A !== 0 || B !== 0)
        appendTightPair(
          points,
          xMin,
          liftTightY(anchorY, 2 * Math.atan2(B, A) * RAD2DEG),
        );
      appendTightPair(points, xMin, anchorY);

      // x = xMax boundary
      A = a * x1Cos + c * x1Sin;
      B = b * x1Cos + d * x1Sin;
      if (A !== 0 || B !== 0)
        appendTightPair(
          points,
          xMax,
          liftTightY(anchorY, 2 * Math.atan2(B, A) * RAD2DEG),
        );
      appendTightPair(points, xMax, anchorY);

      // y = yMin boundary
      A = a * y0Cos + b * y0Sin;
      B = c * y0Cos + d * y0Sin;
      if (A !== 0 || B !== 0)
        appendTightPair(
          points,
          liftTightX(anchorX, 2 * Math.atan2(B, A) * RAD2DEG),
          yMin,
        );
      appendTightPair(points, anchorX, yMin);

      // y = yMax boundary
      A = a * y1Cos + b * y1Sin;
      B = c * y1Cos + d * y1Sin;
      if (A !== 0 || B !== 0)
        appendTightPair(
          points,
          liftTightX(anchorX, 2 * Math.atan2(B, A) * RAD2DEG),
          yMax,
        );
      appendTightPair(points, anchorX, yMax);

      if (
        !appendTightFamily(points, 1, rotMin, rotMax, anchorX, anchorY, rotationPhase) ||
        !appendTightFamily(points, -1, refMin, refMax, anchorX, anchorY, reflectionPhase)
      )
        return null;
      return points;
    };
  }

  if (tightX && tightY) {
    return (
      m00: number,
      m01: number,
      m10: number,
      m11: number,
      referenceX: number,
      referenceY: number,
      into?: number[],
    ): number[] | null => {
      const anchorX: number = Math.max(xMin, Math.min(xMax, referenceX));
      const anchorY: number = Math.max(yMin, Math.min(yMax, referenceY));
      const points: number[] = into ?? [];
      points.length = 0;
      const liftedAnchorX: number | null =
        Math.abs(anchorX) <= 1024 ? anchorX : (liftX(anchorX, anchorX) ?? null);
      const liftedAnchorY: number | null =
        Math.abs(anchorY) <= 1024 ? anchorY : (liftY(anchorY, anchorY) ?? null);
      appendTightPair(points, liftedAnchorX, liftedAnchorY);
      const scale: number = Math.max(
        Math.abs(m00),
        Math.abs(m01),
        Math.abs(m10),
        Math.abs(m11),
      );
      if (scale === 0) return points;
      const a: number = m00 / scale;
      const b: number = m01 / scale;
      const c: number = m10 / scale;
      const d: number = m11 / scale;

      const rotationPhase: number = Math.atan2(c - b, a + d);
      const reflectionPhase: number = Math.atan2(c + b, a - d);
      appendTightPair(
        points,
        liftTightX(anchorX, (rotationPhase + reflectionPhase) * RAD2DEG),
        liftTightY(anchorY, (reflectionPhase - rotationPhase) * RAD2DEG),
      );
      for (let i: number = 0; i < xEnds.length; ++i) {
        const lx: number | null = liftTightX(anchorX, xEnds[i]!.angle);
        if (lx === null) continue;
        for (let j: number = 0; j < yEnds.length; ++j)
          appendTightPair(points, lx, liftTightY(anchorY, yEnds[j]!.angle));
      }
      for (let i: number = 0; i < xEnds.length; ++i) {
        const { angle, cosine, sine }: IBilinearBoundary = xEnds[i]!;
        const lx: number | null = liftTightX(anchorX, angle);
        if (lx === null) continue;
        const A: number = a * cosine + c * sine;
        const B: number = b * cosine + d * sine;
        if (A !== 0 || B !== 0)
          appendTightPair(
            points,
            lx,
            liftTightY(anchorY, 2 * Math.atan2(B, A) * RAD2DEG),
          );
        appendTightPair(points, lx, liftedAnchorY);
      }
      for (let i: number = 0; i < yEnds.length; ++i) {
        const { angle, cosine, sine }: IBilinearBoundary = yEnds[i]!;
        const ly: number | null = liftTightY(anchorY, angle);
        if (ly === null) continue;
        const A: number = a * cosine + b * sine;
        const B: number = c * cosine + d * sine;
        if (A !== 0 || B !== 0)
          appendTightPair(
            points,
            liftTightX(anchorX, 2 * Math.atan2(B, A) * RAD2DEG),
            ly,
          );
        appendTightPair(points, liftedAnchorX, ly);
      }
      if (
        !appendTightFamily(points, 1, rotMin, rotMax, anchorX, anchorY, rotationPhase) ||
        !appendTightFamily(points, -1, refMin, refMax, anchorX, anchorY, reflectionPhase)
      )
        return null;
      return points;
    };
  }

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
      ok =
        appendBilinearPair(points, liftX(anchorX, px), liftY(anchorY, py)) && ok;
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
    into?: number[],
  ): number[] | null => {
    const anchorX: number = Math.max(xMin, Math.min(xMax, referenceX));
    const anchorY: number = Math.max(yMin, Math.min(yMax, referenceY));
    const points: number[] = into ?? [];
    points.length = 0;
    const liftedAnchorX: number | null | undefined = liftX(anchorX, anchorX);
    const liftedAnchorY: number | null | undefined = liftY(anchorY, anchorY);
    let representable: boolean = appendBilinearPair(
      points,
      liftedAnchorX,
      liftedAnchorY,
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

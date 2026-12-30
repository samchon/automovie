import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { HumanStageWitnessStage } from "./HumanStageWitnessStage";
import type { IHumanStageWitnessFinding } from "./IHumanStageWitnessFinding";
import type { IHumanStageWitnessSection } from "./IHumanStageWitnessSection";

/**
 * Evaluate pre-sliced 2D physical contour segments `(u0, v0, u1, v1)` against
 * an independent section law at two angular spacings outside declared creases.
 */
export function evaluateSectionSegments(
  stage: HumanStageWitnessStage,
  segments: readonly (readonly [number, number, number, number])[],
  section: IHumanStageWitnessSection,
  sampleCounts: readonly [coarse: number, fine: number],
): readonly IHumanStageWitnessFinding[] {
  const findings: IHumanStageWitnessFinding[] = [];
  const [coarseCount, fineCount] = sampleCounts;
  const fineSamples: readonly (number | null)[] = sampleRayRadii(segments, fineCount);
  const coarseSamples: readonly (number | null)[] = sampleRayRadii(segments, coarseCount);

  if (section.expectedCenter !== undefined) {
    let sumU: number = 0;
    let sumV: number = 0;
    let totalLen: number = 0;
    for (let i: number = 0; i < segments.length; ++i) {
      const [u0, v0, u1, v1] = segments[i]!;
      const du: number = u1 - u0;
      const dv: number = v1 - v0;
      const len: number = Math.sqrt(du * du + dv * dv);
      if (len <= 1e-12) continue;
      sumU += 0.5 * (u0 + u1) * len;
      sumV += 0.5 * (v0 + v1) * len;
      totalLen += len;
    }
    if (totalLen > 1e-12) {
      const cu: number = sumU / totalLen;
      const cv: number = sumV / totalLen;
      const centerWorld: AutoMovieVector3Tuple = [
        section.origin[0] + cu * section.uAxis[0] + cv * section.vAxis[0],
        section.origin[1] + cu * section.uAxis[1] + cv * section.vAxis[1],
        section.origin[2] + cu * section.uAxis[2] + cv * section.vAxis[2],
      ];
      const dx: number = centerWorld[0] - section.expectedCenter[0];
      const dy: number = centerWorld[1] - section.expectedCenter[1];
      const dz: number = centerWorld[2] - section.expectedCenter[2];
      const shift: number = Math.sqrt(dx * dx + dy * dy + dz * dz);
      if (shift > section.positionTolerance) {
        findings.push({
          stage,
          kind: "shiftedRing",
          side: section.side,
          feature: section.feature,
          detail: `Physical section centroid shifted by ${(shift * 1000).toFixed(3)} mm (limit ${(section.positionTolerance * 1000).toFixed(3)} mm).`,
          measured: shift,
          limit: section.positionTolerance,
        });
      }
    }
  }

  let maxRadialError: number = 0;
  let worstRadialAngle: number = 0;
  for (const samples of [coarseSamples, fineSamples]) {
    for (let i: number = 0; i < samples.length; ++i) {
      const radius: number | null = samples[i]!;
      const angle: number = (2 * Math.PI * i) / samples.length;
      if (radius === null) {
        findings.push({
          stage,
          kind: "missingPart",
          side: section.side,
          feature: section.feature,
          detail: `Physical section ray ${i} of ${samples.length} at ${((angle * 180) / Math.PI).toFixed(1)} deg missed the surface.`,
          measured: 0,
          limit: 1,
        });
        return findings;
      }
      if (section.expectedRadius === undefined) continue;
      const err: number = Math.abs(radius - section.expectedRadius(angle));
      if (err > maxRadialError) {
        maxRadialError = err;
        worstRadialAngle = angle;
      }
    }
  }

  const coarseDerivs = measureDerivatives(coarseSamples, section.creases);
  const fineDerivs = measureDerivatives(fineSamples, section.creases);
  const hasShelfSlope: boolean =
    section.slopeTolerance !== undefined &&
    (fineDerivs.maxSlope > section.slopeTolerance ||
      coarseDerivs.maxSlope > section.slopeTolerance);
  const hasShelfCurvature: boolean =
    section.curvatureTolerance !== undefined &&
    (fineDerivs.maxCurvature > section.curvatureTolerance ||
      coarseDerivs.maxCurvature > section.curvatureTolerance);
  const spacingGap: number = Math.max(
    Math.abs(fineDerivs.maxSlope - coarseDerivs.maxSlope),
    Math.abs(fineDerivs.maxCurvature - coarseDerivs.maxCurvature),
  );
  const hasSpacingJump: boolean =
    section.spacingStabilityTolerance !== undefined &&
    spacingGap > section.spacingStabilityTolerance;

  if (hasShelfSlope || hasShelfCurvature || hasSpacingJump) {
    const measured: number = hasShelfCurvature
      ? Math.max(fineDerivs.maxCurvature, coarseDerivs.maxCurvature)
      : hasShelfSlope
        ? Math.max(fineDerivs.maxSlope, coarseDerivs.maxSlope)
        : spacingGap;
    const limit: number = hasShelfCurvature
      ? section.curvatureTolerance!
      : hasShelfSlope
        ? section.slopeTolerance!
        : section.spacingStabilityTolerance!;
    findings.push({
      stage,
      kind: "extraShelf",
      side: section.side,
      feature: section.feature,
      detail: `Smooth section profile exceeded derivative bound outside creases (coarse slope ${coarseDerivs.maxSlope.toFixed(4)}, fine slope ${fineDerivs.maxSlope.toFixed(4)}, coarse curv ${coarseDerivs.maxCurvature.toFixed(4)}, fine curv ${fineDerivs.maxCurvature.toFixed(4)}).`,
      measured,
      limit,
    });
  }
  if (
    section.expectedRadius !== undefined &&
    maxRadialError > section.positionTolerance
  ) {
    findings.push({
      stage,
      kind: "shiftedRing",
      side: section.side,
      feature: section.feature,
      detail: `Physical section radial error ${(maxRadialError * 1000).toFixed(3)} mm at ${((worstRadialAngle * 180) / Math.PI).toFixed(1)} deg (limit ${(section.positionTolerance * 1000).toFixed(3)} mm).`,
      measured: maxRadialError,
      limit: section.positionTolerance,
    });
  }

  return findings;
}

function sampleRayRadii(
  segments: readonly (readonly [number, number, number, number])[],
  count: number,
): readonly (number | null)[] {
  const radii: (number | null)[] = new Array<number | null>(count).fill(null);
  for (let i: number = 0; i < count; ++i) {
    const angle: number = (2 * Math.PI * i) / count;
    const dx: number = AutoMovieGeometryMath.cos(angle);
    const dy: number = AutoMovieGeometryMath.sin(angle);
    let best: number = -1;
    for (let s: number = 0; s < segments.length; ++s) {
      const [u0, v0, u1, v1] = segments[s]!;
      const ex: number = u1 - u0;
      const ey: number = v1 - v0;
      const denom: number = dx * ey - dy * ex;
      if (Math.abs(denom) <= 1e-12) continue;
      const tRay: number = (u0 * ey - v0 * ex) / denom;
      const tSeg: number = (u0 * dy - v0 * dx) / denom;
      if (tRay >= 0 && tSeg >= -1e-6 && tSeg <= 1 + 1e-6 && tRay > best) {
        best = tRay;
      }
    }
    radii[i] = best >= 0 ? best : null;
  }
  return radii;
}

function measureDerivatives(
  samples: readonly (number | null)[],
  creases: IHumanStageWitnessSection["creases"],
): { readonly maxSlope: number; readonly maxCurvature: number } {
  const n: number = samples.length;
  const h: number = (2 * Math.PI) / n;
  let maxSlope: number = 0;
  let maxCurvature: number = 0;
  for (let i: number = 0; i < n; ++i) {
    const angle: number = i * h;
    if (inCrease(angle, creases)) continue;
    const prev: number | null = samples[(i - 1 + n) % n]!;
    const curr: number | null = samples[i]!;
    const next: number | null = samples[(i + 1) % n]!;
    if (prev === null || curr === null || next === null) continue;
    const slope: number = Math.abs((next - prev) / (2 * h));
    const curv: number = Math.abs((next - 2 * curr + prev) / (h * h));
    if (slope > maxSlope) maxSlope = slope;
    if (curv > maxCurvature) maxCurvature = curv;
  }
  return { maxSlope, maxCurvature };
}

function inCrease(
  angle: number,
  creases: IHumanStageWitnessSection["creases"],
): boolean {
  if (!creases || creases.length === 0) return false;
  for (let i: number = 0; i < creases.length; ++i) {
    const { angle: target, halfWidth } = creases[i]!;
    let delta: number = (angle - target) % (2 * Math.PI);
    if (delta > Math.PI) delta -= 2 * Math.PI;
    if (delta < -Math.PI) delta += 2 * Math.PI;
    if (Math.abs(delta) <= halfWidth) return true;
  }
  return false;
}

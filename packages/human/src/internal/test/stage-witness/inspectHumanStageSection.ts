import type { HumanStageWitnessStage } from "./HumanStageWitnessStage";
import type { IHumanStageWitnessFinding } from "./IHumanStageWitnessFinding";
import type { IHumanStageWitnessSection } from "./IHumanStageWitnessSection";
import { evaluateSectionSegments } from "./evaluateSectionSegments";

/**
 * Slice a physical triangle mesh on a plane and inspect centroid shift, radial
 * error, slope and second derivative at two angular spacings outside declared creases.
 *
 * Reads only physical vertex positions and triangle indices. Chart coordinates
 * and part ownership labels are never consulted.
 */
export function inspectHumanStageSection(
  stage: HumanStageWitnessStage,
  positions: ArrayLike<number>,
  indices: ArrayLike<number>,
  section: IHumanStageWitnessSection,
  sampleCounts: readonly [coarse: number, fine: number],
): readonly IHumanStageWitnessFinding[] {
  const segments: [number, number, number, number][] = slicePhysicalPlane(
    positions,
    indices,
    section,
  );
  if (segments.length === 0) {
    return [
      {
        stage,
        kind: "missingPart",
        side: section.side,
        feature: section.feature,
        detail: `No physical triangle crosses section plane for ${section.feature}.`,
        measured: 0,
        limit: 1,
      },
    ];
  }
  return evaluateSectionSegments(stage, segments, section, sampleCounts);
}

/** Return the segments in the supplied section frame, expressed in metres. */
export function slicePhysicalPlane(
  positions: ArrayLike<number>,
  indices: ArrayLike<number>,
  section: Pick<IHumanStageWitnessSection, "origin" | "normal" | "uAxis" | "vAxis" | "maxRadius">,
): [number, number, number, number][] {
  const [ox, oy, oz] = section.origin;
  const [nx, ny, nz] = section.normal;
  const [ux, uy, uz] = section.uAxis;
  const [vx, vy, vz] = section.vAxis;
  const segments: [number, number, number, number][] = [];
  const hits: [number, number][] = [];

  for (let t: number = 0; t < indices.length; t += 3) {
    const a: number = 3 * indices[t]!;
    const b: number = 3 * indices[t + 1]!;
    const c: number = 3 * indices[t + 2]!;
    const ax: number = positions[a]! - ox;
    const ay: number = positions[a + 1]! - oy;
    const az: number = positions[a + 2]! - oz;
    const bx: number = positions[b]! - ox;
    const by: number = positions[b + 1]! - oy;
    const bz: number = positions[b + 2]! - oz;
    const cx: number = positions[c]! - ox;
    const cy: number = positions[c + 1]! - oy;
    const cz: number = positions[c + 2]! - oz;

    const da: number = ax * nx + ay * ny + az * nz;
    const db: number = bx * nx + by * ny + bz * nz;
    const dc: number = cx * nx + cy * ny + cz * nz;
    if (
      (da > 1e-12 && db > 1e-12 && dc > 1e-12) ||
      (da < -1e-12 && db < -1e-12 && dc < -1e-12)
    ) {
      continue;
    }

    hits.length = 0;
    const pts: readonly (readonly [number, number, number, number])[] = [
      [ax, ay, az, da],
      [bx, by, bz, db],
      [cx, cy, cz, dc],
    ];
    for (let e: number = 0; e < 3; ++e) {
      const p0 = pts[e]!;
      const p1 = pts[(e + 1) % 3]!;
      const d0: number = p0[3];
      const d1: number = p1[3];
      if (Math.abs(d0) <= 1e-12) {
        hits.push([
          p0[0] * ux + p0[1] * uy + p0[2] * uz,
          p0[0] * vx + p0[1] * vy + p0[2] * vz,
        ]);
      } else if ((d0 > 0 && d1 < 0) || (d0 < 0 && d1 > 0)) {
        const s: number = d0 / (d0 - d1);
        const px: number = p0[0] + s * (p1[0] - p0[0]);
        const py: number = p0[1] + s * (p1[1] - p0[1]);
        const pz: number = p0[2] + s * (p1[2] - p0[2]);
        hits.push([
          px * ux + py * uy + pz * uz,
          px * vx + py * vy + pz * vz,
        ]);
      }
    }
    if (hits.length >= 2) {
      const h0 = hits[0]!;
      let bestIdx: number = 1;
      let bestDist2: number = -1;
      for (let i: number = 1; i < hits.length; ++i) {
        const du: number = hits[i]![0] - h0[0];
        const dv: number = hits[i]![1] - h0[1];
        const d2: number = du * du + dv * dv;
        if (d2 > bestDist2) {
          bestDist2 = d2;
          bestIdx = i;
        }
      }
      if (bestDist2 > 1e-18) {
        const h1 = hits[bestIdx]!;
        if (section.maxRadius !== undefined) {
          const midU: number = 0.5 * (h0[0] + h1[0]);
          const midV: number = 0.5 * (h0[1] + h1[1]);
          if (midU * midU + midV * midV > section.maxRadius * section.maxRadius) continue;
        }
        segments.push([h0[0], h0[1], h1[0], h1[1]]);
      }
    }
  }
  return segments;
}

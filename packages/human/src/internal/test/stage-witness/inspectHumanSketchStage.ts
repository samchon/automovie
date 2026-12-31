import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanSkinSketch } from "../../profile-loft/IHumanSkinSketch";
import type { HumanStageWitnessStage } from "./HumanStageWitnessStage";
import type { IHumanStageMeshReport } from "./IHumanStageMeshReport";
import type { IHumanStageWitnessFinding } from "./IHumanStageWitnessFinding";
import type { IHumanStageWitnessSpec } from "./IHumanStageWitnessSpec";
import { evaluateSectionSegments } from "./evaluateSectionSegments";

/**
 * Inspect pre-mesh section rows (`analyticSection` or `sampledRing`) in the
 * same physical skin coordinate frame as assembled meshes (+X forward, +Y up,
 * +Z right in metres).
 *
 * Sketch coordinates in millimetres (+X left, +Y up, +Z forward) are converted
 * into metres (+X forward, +Y up, +Z right). Entries listed in `mirrored` are
 * also evaluated on the right side by negating the sketch's left coordinate.
 */
export function inspectHumanSketchStage(
  stage: Extract<HumanStageWitnessStage, "analyticSection" | "sampledRing">,
  sketches: Readonly<Record<string, IHumanSkinSketch>>,
  spec: IHumanStageWitnessSpec,
  options?: {
    /** Base part names that are mirrored to the right side when no `.right` sketch is present. */
    readonly mirrored?: ReadonlySet<string>;
    /** Part names that act as subtractive cavities rather than additive body sheets. */
    readonly cavities?: ReadonlySet<string>;
  },
): IHumanStageMeshReport {
  const mirrored: ReadonlySet<string> = options?.mirrored ?? new Set();
  const cavities: ReadonlySet<string> = options?.cavities ?? new Set();
  const additivePoints: AutoMovieVector3Tuple[] = [];
  const additiveOwners: string[] = [];
  const cavityPoints: AutoMovieVector3Tuple[] = [];
  const allRows: AutoMovieVector3Tuple[][] = [];

  for (const [name, sketch] of Object.entries(sketches)) {
    const isExplicitRight: boolean = name.endsWith(".right");
    const baseName: string = isExplicitRight ? name.slice(0, -6) : name;
    const isCavity: boolean = cavities.has(baseName);
    const targetPoints: AutoMovieVector3Tuple[] = isCavity ? cavityPoints : additivePoints;
    const appendOccurrence = (reflectRight: boolean): void => {
      const owner = reflectRight ? `${baseName}.right` : baseName;
      const convert = ([lx, uy, fz]: AutoMovieVector3Tuple): AutoMovieVector3Tuple => [
        fz * 0.001,
        uy * 0.001,
        (reflectRight ? lx : -lx) * 0.001,
      ];
      for (let r: number = 0; r < sketch.rows.length; ++r) {
        const row: AutoMovieVector3Tuple[] = sketch.rows[r]!.map(convert);
        for (let k: number = 0; k < row.length; ++k) targetPoints.push(row[k]!);
        if (!isCavity) allRows.push(row);
      }
      if (sketch.start) targetPoints.push(convert(sketch.start));
      if (sketch.end) targetPoints.push(convert(sketch.end));
      if (!isCavity) while (additiveOwners.length < additivePoints.length) additiveOwners.push(owner);
    };
    appendOccurrence(isExplicitRight);
    if (!isExplicitRight && mirrored.has(name) && !Object.hasOwn(sketches, `${name}.right`)) {
      appendOccurrence(true);
    }
  }

  const findings: IHumanStageWitnessFinding[] = [];
  if (spec.parts !== undefined) {
    for (let p: number = 0; p < spec.parts.length; ++p) {
      const part = spec.parts[p]!;
      const r2: number = part.radius * part.radius;
      const [px, py, pz] = part.probe;
      let count: number = 0;
      for (let i: number = 0; i < additivePoints.length; ++i) {
        const pt = additivePoints[i]!;
        if (part.owner !== undefined && additiveOwners[i] !== part.owner) continue;
        if (part.requireSideMatch && part.side !== "midline" &&
          (part.side === "left" ? pt[2] >= 0 : pt[2] <= 0)) continue;
        const dx: number = pt[0] - px;
        const dy: number = pt[1] - py;
        const dz: number = pt[2] - pz;
        if (dx * dx + dy * dy + dz * dz <= r2) ++count;
      }
      const minRequired: number = part.minTriangles ?? 1;
      if (count < minRequired) {
        findings.push({
          stage,
          kind: "missingPart",
          side: part.side,
          feature: part.feature,
          detail: `Pre-mesh stage ${stage} has ${count} sample points for ${part.feature} (${part.side}) within ${(part.radius * 1000).toFixed(2)} mm (required >= ${minRequired}).`,
          measured: count,
          limit: minRequired,
        });
      }
    }
  }

  if (spec.openings !== undefined) {
    for (let o: number = 0; o < spec.openings.length; ++o) {
      const opening = spec.openings[o]!;
      const [cx, cy, cz] = opening.center;
      const [ax, ay, az] = opening.axis;
      const r2: number = opening.radius * opening.radius;
      const searchPoints: readonly AutoMovieVector3Tuple[] =
        cavityPoints.length > 0 ? cavityPoints : additivePoints;
      let maxDepth: number = -Infinity;
      let interior: number = 0;
      for (let i: number = 0; i < searchPoints.length; ++i) {
        const pt = searchPoints[i]!;
        const dx: number = pt[0] - cx;
        const dy: number = pt[1] - cy;
        const dz: number = pt[2] - cz;
        const depth: number = dx * ax + dy * ay + dz * az;
        const rx: number = dx - depth * ax;
        const ry: number = dy - depth * ay;
        const rz: number = dz - depth * az;
        if (rx * rx + ry * ry + rz * rz <= r2 && depth > 0) {
          if (depth > maxDepth) maxDepth = depth;
          if (depth >= 0.5 * opening.minDepth) ++interior;
        }
      }
      const minSamples: number = opening.minInteriorSamples ?? 1;
      if (maxDepth < opening.minDepth || interior < minSamples) {
        findings.push({
          stage,
          kind: "lostOpening",
          side: opening.side,
          feature: opening.feature,
          detail: `Pre-mesh stage ${stage} opening ${opening.feature} reached depth ${(Math.max(0, maxDepth) * 1000).toFixed(3)} mm with ${interior} samples.`,
          measured: maxDepth < 0 ? 0 : maxDepth,
          limit: opening.minDepth,
        });
      }
    }
  }

  if (spec.sections !== undefined) {
    const sampleCounts: readonly [number, number] = spec.profileSampleCounts ?? [16, 32];
    for (let s: number = 0; s < spec.sections.length; ++s) {
      const section = spec.sections[s]!;
      const [ox, oy, oz] = section.origin;
      const [nx, ny, nz] = section.normal;
      const [ux, uy, uz] = section.uAxis;
      const [vx, vy, vz] = section.vAxis;
      let bestRow: AutoMovieVector3Tuple[] | null = null;
      let bestPlaneError: number = Infinity;
      let bestCenterError: number = Infinity;
      for (let r: number = 0; r < allRows.length; ++r) {
        const row = allRows[r]!;
        if (row.length < 3) continue;
        let meanDist: number = 0;
        let u = 0;
        let v = 0;
        for (let k: number = 0; k < row.length; ++k) {
          const pt = row[k]!;
          u += (pt[0] - ox) * ux + (pt[1] - oy) * uy + (pt[2] - oz) * uz;
          v += (pt[0] - ox) * vx + (pt[1] - oy) * vy + (pt[2] - oz) * vz;
          meanDist += Math.abs(
            (pt[0] - ox) * nx + (pt[1] - oy) * ny + (pt[2] - oz) * nz,
          );
        }
        meanDist /= row.length;
        const centerError = Math.hypot(u, v) / row.length;
        if (section.maxRadius !== undefined && centerError > section.maxRadius) continue;
        if (meanDist < bestPlaneError || (meanDist === bestPlaneError && centerError < bestCenterError)) {
          bestPlaneError = meanDist;
          bestCenterError = centerError;
          bestRow = row;
        }
      }
      if (bestRow === null || bestPlaneError > Math.max(0.01, 10 * section.positionTolerance)) {
        findings.push({
          stage,
          kind: "missingPart",
          side: section.side,
          feature: section.feature,
          detail: `Pre-mesh stage ${stage} has no section row near plane for ${section.feature}.`,
          measured: bestPlaneError,
          limit: section.positionTolerance,
        });
        continue;
      }
      const segments: [number, number, number, number][] = [];
      for (let k: number = 0; k < bestRow.length; ++k) {
        const p0 = bestRow[k]!;
        const p1 = bestRow[(k + 1) % bestRow.length]!;
        const u0: number = (p0[0] - ox) * ux + (p0[1] - oy) * uy + (p0[2] - oz) * uz;
        const v0: number = (p0[0] - ox) * vx + (p0[1] - oy) * vy + (p0[2] - oz) * vz;
        const u1: number = (p1[0] - ox) * ux + (p1[1] - oy) * uy + (p1[2] - oz) * uz;
        const v1: number = (p1[0] - ox) * vx + (p1[1] - oy) * vy + (p1[2] - oz) * vz;
        segments.push([u0, v0, u1, v1]);
      }
      findings.push(...evaluateSectionSegments(stage, segments, section, sampleCounts));
    }
  }

  return {
    stage,
    vertices: additivePoints.length + cavityPoints.length,
    edges: 0,
    triangles: 0,
    eulerCharacteristic: 0,
    components: 0,
    closedSphereLike: false,
    openEdges: 0,
    nonManifoldEdges: 0,
    nonManifoldVertices: 0,
    reversedFaces: 0,
    selfIntersections: 0,
    findings,
  };
}

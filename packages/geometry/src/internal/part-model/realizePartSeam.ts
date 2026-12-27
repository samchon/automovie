import type {
  IAutoMovieMesh,
  IAutoMovieVector2,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IAutoMovieGeometryPartCompiled } from "../../model/IAutoMovieGeometryPartCompiled";
import { acosBinary64 } from "../binary64/binary64Operations/acosBinary64";
import { mergeMeshes } from "../mesh-building/mergeMeshes";
import { transformMesh } from "../mesh-building/transformMesh";
import { inspectMeshTopology } from "../mesh-inspection/inspectMeshTopology";
import { weldDistance } from "../mesh-topology/weldDistance";
import type { ModelIssues } from "../model-runtime/ModelIssues";
import { invertFrame } from "../model-runtime/invertFrame";
import { rotateVector } from "../rotation/quaternion/rotateVector";
import { add, distance, dot, length, normalize, scale, subtract } from "../vectors/vector3";
import type { ILoftBoundaryEnd } from "./ILoftBoundaryEnd";
import { evaluateLoftBoundaryEnd } from "./evaluateLoftBoundaryEnd";
import { loftMatchesBoundary } from "./loftMatchesBoundary";
import { meshLoftWithSeam } from "./meshLoftWithSeam";

/**
 * Validate and realize one optional planar G0 or G1 visual seam between two High boundaries
 * belonging to the same rigid link.
 *
 * Returns `"inactive"` when both ends are Low, `"rejected"` (with deterministic findings
 * and untouched originals) when any geometric, kinematic, detail or tolerance proof fails,
 * or `"realized"` with replacement meshes for both sides sharing one exact seam ring.
 */
export function realizePartSeam(
  seam: IAutoMovieGeometryPartCompiled.ISeam,
  detailA: "low" | "high",
  detailB: "low" | "high",
  claimedStrips: Map<string, [number, number][]>,
  issues: ModelIssues,
):
  | { readonly status: "inactive" }
  | { readonly status: "rejected" }
  | {
      readonly status: "realized";
      readonly meshA: IAutoMovieMesh;
      readonly meshB: IAutoMovieMesh;
      readonly maxG0: number;
      readonly maxG1: number;
    } {
  const path: readonly (string | number)[] = seam.sourcePath;
  const { a, b, policy } = seam;
  if (a === null || b === null) {
    issues.tell(
      "model.drawing",
      "reference",
      path,
      `Seam endpoint boundary failed to resolve.`,
      a === null ? "a" : "b",
    );
    return { status: "rejected" };
  }

  // Detail resolution: Low + Low is inactive; mixed Low/High reports unsatisfied requested join.
  if (detailA === "low" && detailB === "low") {
    return { status: "inactive" };
  }
  if (detailA !== "high" || detailB !== "high") {
    issues.tell(
      "model.drawing",
      "conflict",
      path,
      `Seam requires both ends at High detail; received (${detailA}, ${detailB}). Retaining separate drawings.`,
      `${detailA}/${detailB}`,
    );
    return { status: "rejected" };
  }

  // Same rigid link, non-deforming, non-breakable, non-unmapped.
  if (a.link !== b.link) {
    issues.tell(
      "model.drawing",
      "unsupported",
      path,
      `Cannot join boundaries across different moving links ("${a.link}" vs "${b.link}").`,
      b.link,
    );
    return { status: "rejected" };
  }
  if (a.deforming || b.deforming) {
    issues.tell(
      "model.drawing",
      "unsupported",
      path,
      `Cannot realize a rigid visual seam on a deforming mesh.`,
      null,
    );
    return { status: "rejected" };
  }
  if (a.breakable || b.breakable) {
    issues.tell(
      "model.drawing",
      "unsupported",
      path,
      `Cannot realize a rigid visual seam across a breakable boundary.`,
      null,
    );
    return { status: "rejected" };
  }

  // Policy & cap validation.
  if (policy.distance >= 0 && policy.distance !== Infinity) {
    // Valid nonnegative G0 tolerance.
  } else {
    issues.tell(
      "model.drawing",
      "range",
      [...path, "policy", "distance"],
      `Expected nonnegative seam distance tolerance in metres; received ${policy.distance} m.`,
      policy.distance,
    );
    return { status: "rejected" };
  }
  if (policy.continuity === "G1") {
    if (
      policy.angle !== undefined &&
      policy.angle >= 0 &&
      policy.angle !== Infinity
    ) {
      // Valid nonnegative G1 angle tolerance.
    } else {
      issues.tell(
        "model.drawing",
        "range",
        [...path, "policy", "angle"],
        `G1 seam requires a nonnegative angle tolerance in degrees.`,
        policy.angle ?? null,
      );
      return { status: "rejected" };
    }
  }
  if (a.boundary.cap !== b.boundary.cap) {
    issues.tell(
      "model.drawing",
      "conflict",
      path,
      `Mismatched seam cap intent ("${a.boundary.cap}" vs "${b.boundary.cap}").`,
      a.boundary.cap,
    );
    return { status: "rejected" };
  }
  if (a.boundary.strip < 0 || b.boundary.strip < 0) {
    issues.tell(
      "model.drawing",
      "range",
      path,
      `Editable seam strip depth must be nonnegative in metres.`,
      Math.min(a.boundary.strip, b.boundary.strip),
    );
    return { status: "rejected" };
  }

  const matchA = loftMatchesBoundary(a);
  if (!matchA.ok) {
    issues.tell("model.drawing", "unsupported", [...path, "a"], matchA.reason, a.boundary.feature);
    return { status: "rejected" };
  }
  const matchB = loftMatchesBoundary(b);
  if (!matchB.ok) {
    issues.tell("model.drawing", "unsupported", [...path, "b"], matchB.reason, b.boundary.feature);
    return { status: "rejected" };
  }

  const endARes = evaluateLoftBoundaryEnd(
    matchA.loft,
    a.boundary.loop,
    a.boundary.end,
    a.frameInLink,
  );
  if (!endARes.ok) {
    issues.tell("model.drawing", "range", [...path, "a"], endARes.reason, a.boundary.loop);
    return { status: "rejected" };
  }
  const endBRes = evaluateLoftBoundaryEnd(
    matchB.loft,
    b.boundary.loop,
    b.boundary.end,
    b.frameInLink,
  );
  if (!endBRes.ok) {
    issues.tell("model.drawing", "range", [...path, "b"], endBRes.reason, b.boundary.loop);
    return { status: "rejected" };
  }
  const endA: ILoftBoundaryEnd = endARes.value;
  const endB: ILoftBoundaryEnd = endBRes.value;

  // Reject overlapping strip claims on the same occurrence + loop.
  const stripIntervalA: [number, number] = stripInterval(
    endA.station,
    a.boundary.end,
    a.boundary.strip,
  );
  const stripIntervalB: [number, number] = stripInterval(
    endB.station,
    b.boundary.end,
    b.boundary.strip,
  );
  const keyA: string = JSON.stringify([a.occurrence, a.boundary.loop]);
  const keyB: string = JSON.stringify([b.occurrence, b.boundary.loop]);
  if (
    overlapsClaimed(claimedStrips.get(keyA), stripIntervalA) ||
    overlapsClaimed(claimedStrips.get(keyB), stripIntervalB)
  ) {
    issues.tell(
      "model.drawing",
      "conflict",
      path,
      `Competing seam edits overlap on the same boundary strip.`,
      null,
    );
    return { status: "rejected" };
  }

  if (a.boundary.strip > endA.axialSpan || b.boundary.strip > endB.axialSpan) {
    issues.tell(
      "model.drawing",
      "range",
      path,
      `Declared editable strip exceeds loop axial span.`,
      Math.max(a.boundary.strip, b.boundary.strip),
    );
    return { status: "rejected" };
  }

  // Common plane check (rejects angled axes / T-junctions).
  const normalAlignment: number = Math.abs(
    dot(endA.plane.normal, endB.plane.normal),
  );
  if (normalAlignment < 1 - 1e-6) {
    const planeAngle: number =
      acosBinary64(Math.min(1, normalAlignment)) * (180 / Math.PI);
    issues.tell(
      "model.drawing",
      "unsupported",
      path,
      `Boundary end planes are not coplanar (angle ${planeAngle} deg); angled transitions or T-junctions require an explicit transition.`,
      planeAngle,
    );
    return { status: "rejected" };
  }
  const planeOffset: number = Math.abs(
    dot(subtract(endB.plane.origin, endA.plane.origin), endA.plane.normal),
  );
  if (planeOffset > policy.distance + 1e-9) {
    issues.tell(
      "model.drawing",
      "range",
      path,
      `Boundary planes are separated by ${planeOffset} m along their normal, exceeding tolerance ${policy.distance} m.`,
      planeOffset,
    );
    return { status: "rejected" };
  }

  // Require opposing outward axial directions so parts meet from opposite sides of the common plane.
  const axialDot: number = dot(endA.outwardAxis, endB.outwardAxis);
  if (axialDot > -0.5) {
    issues.tell(
      "model.drawing",
      "unsupported",
      path,
      `Boundaries lie on the same side of the common plane rather than meeting end-to-end.`,
      axialDot,
    );
    return { status: "rejected" };
  }

  // Require matching loop kind (outer vs hole) and matching hole count on the common plane.
  if (endA.hole !== endB.hole) {
    issues.tell(
      "model.drawing",
      "conflict",
      path,
      `Cannot join an outer boundary loop with a hole boundary loop.`,
      null,
    );
    return { status: "rejected" };
  }
  if (
    a.boundary.cap === "remove" &&
    (endA.holeCountAtEnd !== endB.holeCountAtEnd ||
      endA.outerCountAtEnd !== endB.outerCountAtEnd)
  ) {
    issues.tell(
      "model.drawing",
      "unsupported",
      path,
      `Hole-count or loop-count mismatch at seam plane (A: ${endA.outerCountAtEnd} outer/${endA.holeCountAtEnd} hole, B: ${endB.outerCountAtEnd} outer/${endB.holeCountAtEnd} hole).`,
      endB.holeCountAtEnd,
    );
    return { status: "rejected" };
  }

  // Project both loops into A's common 2D basis (O_a, U, V) to align traversal, marks and corners.
  const basisOrigin: IAutoMovieVector3 = endA.plane.origin;
  const basisU: IAutoMovieVector3 = endA.plane.x;
  const basisV: IAutoMovieVector3 = endA.plane.y;
  const project2D = (pt: IAutoMovieVector3): IAutoMovieVector2 => {
    const rel: IAutoMovieVector3 = subtract(pt, basisOrigin);
    return { x: dot(rel, basisU), y: dot(rel, basisV) };
  };

  const areaA: number = signedArea2D(
    endA.marks.map((m) => project2D(m.point)),
  );
  const areaB: number = signedArea2D(
    endB.marks.map((m) => project2D(m.point)),
  );
  const reverseB: boolean = (areaA > 0) !== (areaB > 0);

  // Align cyclic marks and start phase between A and B.
  const alignment = alignLoopSpans(endA, endB, reverseB);
  if (!alignment.ok) {
    issues.tell("model.drawing", "conflict", path, alignment.reason, null);
    return { status: "rejected" };
  }

  // Sample every arc-length span to prove G0 positional separation and G1 tangent-plane angle.
  const samplesPerSpan: number = Math.max(
    16,
    Math.ceil(64 / Math.max(1, alignment.spans.length)),
  );
  let maxG0: number = 0;
  let worstG0Span: number = 0;
  let maxG1: number = 0;
  let worstG1Span: number = 0;
  let reach: number = 1;
  const sharedPhasesA: number[] = [];
  const sharedPhasesB: number[] = [];

  for (const [spanIdx, span] of alignment.spans.entries()) {
    const arcA: readonly number[] = arcLengthTable(endA, span.aStart, span.aEnd, false, 64);
    const arcB: readonly number[] = arcLengthTable(endB, span.bStart, span.bEnd, reverseB, 64);
    const withinA: number = phaseAtArcFraction(span.aStart, span.aEnd, false, arcA, 0.5);
    const withinB: number = phaseAtArcFraction(span.bStart, span.bEnd, reverseB, arcB, 0.5);

    for (let k: number = 0; k < samplesPerSpan; ++k) {
      const frac: number = k / samplesPerSpan;
      const phaseA: number = phaseAtArcFraction(span.aStart, span.aEnd, false, arcA, frac);
      const phaseB: number = phaseAtArcFraction(span.bStart, span.bEnd, reverseB, arcB, frac);

      const sampleA: ReturnType<ILoftBoundaryEnd["sample"]> = endA.sample(phaseA, withinA);
      const sampleB: ReturnType<ILoftBoundaryEnd["sample"]> = endB.sample(phaseB, withinB);
      reach = Math.max(
        reach,
        length(sampleA.point),
        length(sampleB.point),
      );
      const sep: number = distance(sampleA.point, sampleB.point);
      if (sep > maxG0) {
        maxG0 = sep;
        worstG0Span = spanIdx;
      }

      sharedPhasesA.push(wrap01(phaseA));
      sharedPhasesB.push(wrap01(phaseB));

      // Check G1 only on smooth interior samples (k > 0 avoids sharp corners at span endpoints).
      const isCornerEndpoint: boolean = k === 0 && (span.startCornerA || span.startCornerB);
      if (policy.continuity === "G1" && !isCornerEndpoint) {
        if (sampleA.degenerateTangent || sampleB.degenerateTangent) {
          issues.tell(
            "model.drawing",
            "range",
            path,
            `Zero tangent at span ${spanIdx} leaves G1 tangent plane direction unproven.`,
            spanIdx,
          );
          return { status: "rejected" };
        }
        const cosAngle: number = Math.max(
          -1,
          Math.min(1, dot(sampleA.outwardNormal, sampleB.outwardNormal)),
        );
        const angleDeg: number = acosBinary64(cosAngle) * (180 / Math.PI);
        if (angleDeg > maxG1) {
          maxG1 = angleDeg;
          worstG1Span = spanIdx;
        }
      }
    }
  }

  const g0Tol: number = weldDistance(reach);
  if (maxG0 > policy.distance + g0Tol) {
    issues.tell(
      "model.drawing",
      "range",
      path,
      `G0 separation ${maxG0} m on boundary span ${worstG0Span} exceeds tolerance ${policy.distance} m.`,
      maxG0,
    );
    return { status: "rejected" };
  }

  let needStripBlend: boolean = false;
  if (policy.continuity === "G1") {
    const allowedDeg: number = policy.angle!;
    if (maxG1 > allowedDeg + 1e-9) {
      if (a.boundary.strip > 0 || b.boundary.strip > 0) {
        needStripBlend = true;
      } else {
        issues.tell(
          "model.drawing",
          "range",
          path,
          `G1 tangent-plane deviation ${maxG1} deg on span ${worstG1Span} exceeds tolerance ${allowedDeg} deg with zero strip allowance.`,
          maxG1,
        );
        return { status: "rejected" };
      }
    }
  }

  // Build shared target axial flow inside editable strip(s) if G1 smoothing is authorized.
  const invA = invertFrame(a.frameInLink);
  const invB = invertFrame(b.frameInLink);
  const flowTargetLocalA =
    needStripBlend && a.boundary.strip > 0
      ? buildStripSlopeTarget(endA, endB, alignment, reverseB, a.boundary.end, b.boundary.end, invA.rotation, true)
      : undefined;
  const flowTargetLocalB =
    needStripBlend && b.boundary.strip > 0
      ? buildStripSlopeTarget(endA, endB, alignment, reverseB, a.boundary.end, b.boundary.end, invB.rotation, false)
      : undefined;

  const sortedA: readonly number[] = uniqueSortedPhases(sharedPhasesA);
  const sortedB: readonly number[] = uniqueSortedPhases(sharedPhasesB);
  const omitA: ReadonlySet<number> | undefined =
    a.boundary.cap === "remove" ? new Set([endA.station]) : undefined;
  const omitB: ReadonlySet<number> | undefined =
    b.boundary.cap === "remove" ? new Set([endB.station]) : undefined;

  let meshA: IAutoMovieMesh;
  let meshB: IAutoMovieMesh;
  try {
    meshA = meshLoftWithSeam(matchA.loft, {
      ...(omitA ? { omitCapsAt: omitA } : {}),
      loopPhases: new Map([[a.boundary.loop, sortedA]]),
      ...(flowTargetLocalA
        ? {
            stripBlend: {
              loopName: a.boundary.loop,
              end: a.boundary.end,
              strip: a.boundary.strip,
              targetSlope2D: flowTargetLocalA,
            },
          }
        : {}),
      uvMode: a.boundary.uv,
    });
    meshB = meshLoftWithSeam(matchB.loft, {
      ...(omitB ? { omitCapsAt: omitB } : {}),
      loopPhases: new Map([[b.boundary.loop, sortedB]]),
      ...(flowTargetLocalB
        ? {
            stripBlend: {
              loopName: b.boundary.loop,
              end: b.boundary.end,
              strip: b.boundary.strip,
              targetSlope2D: flowTargetLocalB,
            },
          }
        : {}),
      uvMode: b.boundary.uv,
    });
  } catch (error) {
    issues.tell(
      "model.drawing",
      "range",
      path,
      error instanceof Error ? error.message : `Seam meshing failed.`,
      null,
    );
    return { status: "rejected" };
  }

  // Verify combined topology in the shared link frame (manifold, non-degenerate, outward volume).
  const combined: IAutoMovieMesh = mergeMeshes([
    transformMesh(meshA, {
      translation: a.frameInLink.translation,
      rotation: a.frameInLink.rotation,
    }),
    transformMesh(meshB, {
      translation: b.frameInLink.translation,
      rotation: b.frameInLink.rotation,
    }),
  ]);
  const topology = inspectMeshTopology(combined);
  if (
    !topology.triangles ||
    topology.degenerate ||
    topology.nonManifoldEdges ||
    (topology.watertight && topology.volume <= 0)
  ) {
    issues.tell(
      "model.drawing",
      "range",
      path,
      `Realized seam failed manifold or winding verification; retaining original drawings.`,
      null,
    );
    return { status: "rejected" };
  }

  // Record claimed strips to reject competing overlapping seam edits.
  claimStrip(claimedStrips, keyA, stripIntervalA);
  claimStrip(claimedStrips, keyB, stripIntervalB);

  return {
    status: "realized",
    meshA,
    meshB,
    maxG0,
    maxG1: needStripBlend ? 0 : maxG1,
  };
}

interface ISpanPair {
  readonly aStart: number;
  readonly aEnd: number;
  readonly bStart: number;
  readonly bEnd: number;
  readonly startCornerA: boolean;
  readonly startCornerB: boolean;
}

function alignLoopSpans(
  endA: ILoftBoundaryEnd,
  endB: ILoftBoundaryEnd,
  reverseB: boolean,
): { readonly ok: true; readonly spans: readonly ISpanPair[] } | { readonly ok: false; readonly reason: string } {
  const namedA: readonly ILoftBoundaryEnd["marks"][number][] = endA.marks.filter(
    (m) => m.mark !== undefined,
  );
  const orderedB: readonly ILoftBoundaryEnd["marks"][number][] = reverseB
    ? [...endB.marks].reverse()
    : endB.marks;
  const namedB: readonly ILoftBoundaryEnd["marks"][number][] = orderedB.filter(
    (m) => m.mark !== undefined,
  );

  if (namedA.length > 0 && namedB.length > 0) {
    if (namedA.length !== namedB.length) {
      return {
        ok: false,
        reason: `Mismatched boundary mark counts (${namedA.length} vs ${namedB.length}).`,
      };
    }
    const startIdx: number = namedB.findIndex(
      (m) => m.mark === namedA[0]!.mark,
    );
    if (startIdx < 0) {
      return {
        ok: false,
        reason: `Missing shared mark "${namedA[0]!.mark}" on peer boundary.`,
      };
    }
    const alignedB: ILoftBoundaryEnd["marks"][number][] = [];
    for (let i: number = 0; i < namedA.length; ++i) {
      const mb: ILoftBoundaryEnd["marks"][number] = namedB[(startIdx + i) % namedB.length]!;
      if (mb.mark !== namedA[i]!.mark) {
        return {
          ok: false,
          reason: `Cyclic mark order mismatch: expected "${namedA[i]!.mark}", found "${mb.mark}".`,
        };
      }
      alignedB.push(mb);
    }
    const spans: ISpanPair[] = [];
    for (let i: number = 0; i < namedA.length; ++i) {
      const next: number = (i + 1) % namedA.length;
      spans.push({
        aStart: namedA[i]!.phase,
        aEnd: next === 0 ? namedA[0]!.phase + 1 : namedA[next]!.phase,
        bStart: alignedB[i]!.phase,
        bEnd: alignedB[next]!.phase,
        startCornerA: namedA[i]!.corner,
        startCornerB: alignedB[i]!.corner,
      });
    }
    return { ok: true, spans };
  }

  // Fallback when no named marks exist: align closest point on B to A(0) and split at corners.
  const pA0: IAutoMovieVector3 = endA.sample(0, 0).point;
  let bestBPhase: number = 0;
  let bestDist: number = Infinity;
  const probeCount: number = 128;
  for (let i: number = 0; i < probeCount; ++i) {
    const p: number = i / probeCount;
    const d: number = distance(pA0, endB.sample(p, p).point);
    if (d < bestDist) {
      bestDist = d;
      bestBPhase = p;
    }
  }
  const hasCornerA: boolean = endA.marks.some((m) => m.corner);
  const hasCornerB: boolean = endB.marks.some((m) => m.corner);
  return {
    ok: true,
    spans: [
      {
        aStart: 0,
        aEnd: 1,
        bStart: bestBPhase,
        bEnd: bestBPhase,
        startCornerA: hasCornerA && endA.marks[0]!.corner,
        startCornerB: hasCornerB && endB.marks[0]!.corner,
      },
    ],
  };
}

function spanDelta(start: number, end: number, reverse: boolean): number {
  if (!reverse) {
    const d: number = end - start;
    return d > 1e-12 ? d : d + 1;
  }
  const d: number = start - end;
  return d > 1e-12 ? d : d + 1;
}

function arcLengthTable(
  end: ILoftBoundaryEnd,
  start: number,
  stop: number,
  reverse: boolean,
  steps: number,
): number[] {
  const delta: number = spanDelta(start, stop, reverse);
  const mid: number = reverse ? start - 0.5 * delta : start + 0.5 * delta;
  const lengths: number[] = [0];
  let prev: IAutoMovieVector3 = end.sample(start, mid).point;
  let total: number = 0;
  for (let i: number = 1; i <= steps; ++i) {
    const t: number = i / steps;
    const p: number = reverse ? start - t * delta : start + t * delta;
    const cur: IAutoMovieVector3 = end.sample(p, mid).point;
    total += distance(prev, cur);
    lengths.push(total);
    prev = cur;
  }
  return lengths;
}

function phaseAtArcFraction(
  start: number,
  stop: number,
  reverse: boolean,
  arcTable: readonly number[],
  frac: number,
): number {
  const delta: number = spanDelta(start, stop, reverse);
  const total: number = arcTable.at(-1)!;
  if (total <= 0) return start;
  const target: number = frac * total;
  const steps: number = arcTable.length - 1;
  let lo: number = 0;
  let hi: number = steps;
  while (lo + 1 < hi) {
    const mid: number = (lo + hi) >> 1;
    if (arcTable[mid]! <= target) lo = mid;
    else hi = mid;
  }
  const segLen: number = arcTable[hi]! - arcTable[lo]!;
  const localFrac: number = segLen > 0 ? (target - arcTable[lo]!) / segLen : 0;
  const t: number = (lo + localFrac) / steps;
  return reverse ? start - t * delta : start + t * delta;
}

function buildStripSlopeTarget(
  endA: ILoftBoundaryEnd,
  endB: ILoftBoundaryEnd,
  alignment: { readonly ok: true; readonly spans: readonly ISpanPair[] },
  reverseB: boolean,
  whichA: "first" | "last",
  whichB: "first" | "last",
  invRot: { readonly x: number; readonly y: number; readonly z: number; readonly w: number },
  forA: boolean,
): (phase: number) => IAutoMovieVector2 {
  // Average through-seam flow direction from A into B; map back into the chosen loft's local (u, v).
  const dirA: number = whichA === "last" ? 1 : -1;
  const dirB: number = whichB === "first" ? 1 : -1;
  const targetPlane = forA ? endA.plane : endB.plane;
  const localU: IAutoMovieVector3 = rotateVector(invRot, targetPlane.x);
  const localV: IAutoMovieVector3 = rotateVector(invRot, targetPlane.y);
  const localAxis: IAutoMovieVector3 = rotateVector(
    invRot,
    forA ? endA.outwardAxis : scale(endB.outwardAxis, -1),
  );
  return (phase: number): IAutoMovieVector2 => {
    // Map phase on A/B to matching peer phase via nearest point on peer end.
    const own = forA ? endA : endB;
    const peer = forA ? endB : endA;
    const ownSample = own.sample(phase, phase);
    let peerPhase: number = phase;
    let bestD: number = Infinity;
    for (const span of alignment.spans) {
      const sStart: number = forA ? span.bStart : span.aStart;
      const sEnd: number = forA ? span.bEnd : span.aEnd;
      const rev: boolean = forA ? reverseB : false;
      const d: number = spanDelta(sStart, sEnd, rev);
      for (let i: number = 0; i <= 16; ++i) {
        const p: number = rev ? sStart - (i / 16) * d : sStart + (i / 16) * d;
        const dist: number = distance(ownSample.point, peer.sample(p, p).point);
        if (dist < bestD) {
          bestD = dist;
          peerPhase = p;
        }
      }
    }
    const sampleA = forA ? ownSample : peer.sample(peerPhase, peerPhase);
    const sampleB = forA ? peer.sample(peerPhase, peerPhase) : ownSample;
    const flowA: IAutoMovieVector3 = normalize(scale(sampleA.stationDerivative, dirA));
    const flowB: IAutoMovieVector3 = normalize(scale(sampleB.stationDerivative, dirB));
    const avgFlow: IAutoMovieVector3 = normalize(add(flowA, flowB));
    const flowLocal: IAutoMovieVector3 = rotateVector(invRot, avgFlow);
    const axialComp: number = dot(flowLocal, localAxis);
    const invAxial: number = Math.abs(axialComp) > 1e-6 ? 1 / axialComp : 0;
    const sign: number = forA ? dirA : dirB;
    return {
      x: sign * dot(flowLocal, localU) * invAxial,
      y: sign * dot(flowLocal, localV) * invAxial,
    };
  };
}

function signedArea2D(points: readonly IAutoMovieVector2[]): number {
  let sum: number = 0;
  for (let i: number = 0; i < points.length; ++i) {
    const a: IAutoMovieVector2 = points[i]!;
    const b: IAutoMovieVector2 = points[(i + 1) % points.length]!;
    sum += a.x * b.y - a.y * b.x;
  }
  return 0.5 * sum;
}

function wrap01(phase: number): number {
  const w: number = ((phase % 1) + 1) % 1;
  return w >= 1 - 1e-12 ? 0 : w;
}

function uniqueSortedPhases(raw: readonly number[]): number[] {
  const sorted: number[] = [...raw].sort((a, b) => a - b);
  const out: number[] = [];
  for (const p of sorted) {
    if (out.length === 0 || p - out.at(-1)! > 1e-9) out.push(p);
  }
  return out;
}

function stripInterval(
  station: number,
  end: "first" | "last",
  strip: number,
): [number, number] {
  return end === "first" ? [station, station + strip] : [station - strip, station];
}

function overlapsClaimed(
  existing: readonly [number, number][] | undefined,
  candidate: readonly [number, number],
): boolean {
  if (!existing) return false;
  for (const [lo, hi] of existing) {
    if (candidate[0] <= hi + 1e-12 && candidate[1] >= lo - 1e-12) return true;
  }
  return false;
}

function claimStrip(
  map: Map<string, [number, number][]>,
  key: string,
  interval: [number, number],
): void {
  const list: [number, number][] | undefined = map.get(key);
  if (list) list.push(interval);
  else map.set(key, [interval]);
}

import type {
  IAutoMovieVector2,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IAutoMovieGeometryPartCompiled } from "../../model/IAutoMovieGeometryPartCompiled";
import { acosBinary64 } from "../binary64/binary64Operations/acosBinary64";
import { atan2Binary64 } from "../binary64/binary64Operations/atan2Binary64";
import { weldDistance } from "../mesh-topology/weldDistance";
import type { ModelIssues } from "../model-runtime/ModelIssues";
import { invertFrame } from "../model-runtime/invertFrame";
import { preparePoint } from "../rigid-transforms/rigidTransform/preparePoint";
import { add, cross, distance, dot, length, normalize, scale, subtract } from "../vectors/vector3";
import type { ILoftBoundaryEnd } from "./ILoftBoundaryEnd";
import type { IProvenSeam } from "./IProvenSeam";
import { evaluateLoftBoundaryEnd } from "./evaluateLoftBoundaryEnd";
import { loftMatchesBoundary } from "./loftMatchesBoundary";
import { partRingKey } from "./partRingKey";

/**
 * Prove one optional planar G0 or G1 visual seam between two High boundaries that belong to
 * the same rigid link, and say what it asks of the drawing on both sides.
 *
 * @returns `null` when both ends are Low, or when a geometric, kinematic, detail or tolerance
 *   proof fails, which is told. Both parts then keep their own drawing here.
 */
export function provePartSeam(
  seam: IAutoMovieGeometryPartCompiled.ISeam,
  detailA: "low" | "high",
  detailB: "low" | "high",
  claimedStrips: Map<string, [number, number][]>,
  issues: ModelIssues,
): IProvenSeam | null {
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
    return null;
  }

  // Detail resolution: Low + Low is inactive; mixed Low/High reports unsatisfied requested join.
  if (detailA === "low" && detailB === "low") {
    return null;
  }
  if (detailA !== "high" || detailB !== "high") {
    issues.tell(
      "model.drawing",
      "conflict",
      path,
      `Seam requires both ends at High detail; received (${detailA}, ${detailB}). Retaining separate drawings.`,
      `${detailA}/${detailB}`,
    );
    return null;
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
    return null;
  }
  if (a.deforming || b.deforming) {
    issues.tell(
      "model.drawing",
      "unsupported",
      path,
      `Cannot realize a rigid visual seam on a deforming mesh.`,
      null,
    );
    return null;
  }
  if (a.breakable || b.breakable) {
    issues.tell(
      "model.drawing",
      "unsupported",
      path,
      `Cannot realize a rigid visual seam across a breakable boundary.`,
      null,
    );
    return null;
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
    return null;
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
      return null;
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
    return null;
  }
  if (a.boundary.strip < 0 || b.boundary.strip < 0) {
    issues.tell(
      "model.drawing",
      "range",
      path,
      `Editable seam strip depth must be nonnegative in metres.`,
      Math.min(a.boundary.strip, b.boundary.strip),
    );
    return null;
  }

  const matchA = loftMatchesBoundary(a);
  if (!matchA.ok) {
    issues.tell("model.drawing", "unsupported", [...path, "a"], matchA.reason, a.boundary.feature);
    return null;
  }
  const matchB = loftMatchesBoundary(b);
  if (!matchB.ok) {
    issues.tell("model.drawing", "unsupported", [...path, "b"], matchB.reason, b.boundary.feature);
    return null;
  }

  const endARes = evaluateLoftBoundaryEnd(
    matchA.loft,
    a.boundary.loop,
    a.boundary.end,
    a.frameInLink,
  );
  if (!endARes.ok) {
    issues.tell("model.drawing", "range", [...path, "a"], endARes.reason, a.boundary.loop);
    return null;
  }
  const endBRes = evaluateLoftBoundaryEnd(
    matchB.loft,
    b.boundary.loop,
    b.boundary.end,
    b.frameInLink,
  );
  if (!endBRes.ok) {
    issues.tell("model.drawing", "range", [...path, "b"], endBRes.reason, b.boundary.loop);
    return null;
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
  const keyA: string = partRingKey(a);
  const keyB: string = partRingKey(b);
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
    return null;
  }

  if (a.boundary.strip > endA.axialSpan || b.boundary.strip > endB.axialSpan) {
    issues.tell(
      "model.drawing",
      "range",
      path,
      `Declared editable strip exceeds loop axial span.`,
      Math.max(a.boundary.strip, b.boundary.strip),
    );
    return null;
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
    return null;
  }
  const planeScale: number = Math.max(
    1,
    length(endA.plane.origin),
    length(endB.plane.origin),
  );
  const planeOffset: number = Math.abs(
    dot(subtract(endB.plane.origin, endA.plane.origin), endA.plane.normal),
  );
  if (planeOffset > policy.distance + weldDistance(planeScale)) {
    issues.tell(
      "model.drawing",
      "range",
      path,
      `Boundary planes are separated by ${planeOffset} m along their normal, exceeding tolerance ${policy.distance} m.`,
      planeOffset,
    );
    return null;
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
    return null;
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
    return null;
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
    return null;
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
    return null;
  }

  // Read the drawing stations and their G1 tangent planes. G0 also covers the intervals below.
  const samplesPerSpan: number = Math.max(
    16,
    Math.ceil(64 / Math.max(1, alignment.spans.length)),
  );
  let maxG0: number = 0;
  let worstG0Span: number = 0;
  let maxG1: number = 0;
  let worstG1Span: number = 0;
  let reach: number = 1;
  const startsA: number[] = [];
  const startsB: number[] = [];
  const betweenA: number[] = [];
  const betweenB: number[] = [];
  /** Both sides at each place where the surface is smooth, for the slopes that they get. */
  const smooth: (readonly [Sample, Sample])[] = [];
  const spans: readonly (readonly [IArc, IArc])[] = alignment.spans.map(
    ({ aStart, aEnd, bStart, bEnd }) => [
      measureArc(endA, aStart, aEnd, false),
      measureArc(endB, bStart, bEnd, reverseB),
    ],
  );

  for (const [spanIdx, [arcA, arcB]] of spans.entries()) {
    const span: ISpanPair = alignment.spans[spanIdx]!;
    const withinA: number = phaseAt(arcA, 0.5);
    const withinB: number = phaseAt(arcB, 0.5);

    for (let k: number = 0; k < samplesPerSpan; ++k) {
      const frac: number = k / samplesPerSpan;
      const phaseA: number = phaseAt(arcA, frac);
      const phaseB: number = phaseAt(arcB, frac);

      (k === 0 ? startsA : betweenA).push(wrap01(phaseA));
      (k === 0 ? startsB : betweenB).push(wrap01(phaseB));

      // Check G1 only on smooth interior samples (k > 0 avoids sharp corners at span endpoints).
      const isCornerEndpoint: boolean = k === 0 && (span.startCornerA || span.startCornerB);
      let pointA: IAutoMovieVector3;
      let pointB: IAutoMovieVector3;
      if (policy.continuity === "G1" && !isCornerEndpoint) {
        const sampleA: Sample = endA.sample(phaseA, withinA);
        const sampleB: Sample = endB.sample(phaseB, withinB);
        pointA = sampleA.point;
        pointB = sampleB.point;
        smooth.push([sampleA, sampleB]);
        if (sampleA.degenerateTangent || sampleB.degenerateTangent) {
          issues.tell(
            "model.drawing",
            "range",
            path,
            `Zero tangent at span ${spanIdx} leaves G1 tangent plane direction unproven.`,
            spanIdx,
          );
          return null;
        }
        const angleDeg: number = angleBetween(sampleA.outwardNormal, sampleB.outwardNormal);
        if (angleDeg > maxG1) {
          maxG1 = angleDeg;
          worstG1Span = spanIdx;
        }
      } else {
        pointA = endA.point(phaseA, withinA);
        pointB = endB.point(phaseB, withinB);
      }
      reach = Math.max(reach, length(pointA), length(pointB));
      const sep: number = distance(pointA, pointB);
      if (sep > maxG0) {
        maxG0 = sep;
        worstG0Span = spanIdx;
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
    return null;
  }

  for (const [index, [a, b]] of spans.entries()) {
    if (!withinGap(endA, a, endB, b, policy.distance + g0Tol)) {
      issues.tell(
        "model.drawing",
        "range",
        path,
        `G0 separation on boundary span ${index} cannot be held within ${policy.distance} m between stations.`,
        index,
      );
      return null;
    }
  }

  let needStripBlend: boolean = false;
  if (policy.continuity === "G1") {
    const allowedDeg: number = policy.angle!;
    if (maxG1 > allowedDeg + ANGLE_ROUNDING) {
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
        return null;
      }
    }
  }

  // Where a strip may bend, both sides take one flow through the seam: the mean of both, or
  // that of the side which must keep its own.
  const bendsA: boolean = needStripBlend && a.boundary.strip > 0;
  const bendsB: boolean = needStripBlend && b.boundary.strip > 0;
  const dirA: number = a.boundary.end === "last" ? 1 : -1;
  const dirB: number = b.boundary.end === "first" ? 1 : -1;
  const flowOf = (sampleA: Sample, sampleB: Sample): IAutoMovieVector3 => {
    const flowA: IAutoMovieVector3 = normalize(scale(sampleA.stationDerivative, dirA));
    const flowB: IAutoMovieVector3 = normalize(scale(sampleB.stationDerivative, dirB));
    return bendsA && bendsB ? normalize(add(flowA, flowB)) : bendsA ? flowB : flowA;
  };
  if (needStripBlend) {
    let left: number = 0;
    let crosses: boolean = true;
    for (const [sampleA, sampleB] of smooth) {
      const flow: IAutoMovieVector3 = flowOf(sampleA, sampleB);
      crosses &&= dot(flow, endA.outwardAxis) > LEAST_CROSSING;
      left = Math.max(
        left,
        angleBetween(normalAlong(sampleA, scale(flow, dirA)), normalAlong(sampleB, scale(flow, dirB))),
      );
    }
    if (!crosses || left > policy.angle! + ANGLE_ROUNDING) {
      issues.tell(
        "model.drawing",
        "range",
        path,
        crosses
          ? `G1 tangent-plane deviation stays ${left} deg after the strips are bent, exceeding tolerance ${policy.angle} deg.`
          : "The surface runs along the seam plane, so no strip can lead it across.",
        left,
      );
      return null;
    }
  }

  const meetOf = (own: 0 | 1): ((phase: number) => number) => {
    const peer: 0 | 1 = own === 0 ? 1 : 0;
    return (phase: number): number => {
      // A phase lies in the one span whose length it does not pass.
      let bestFrom: IArc = spans[0]![own];
      let bestTo: IArc = spans[0]![peer];
      let bestShare: number = turnFrom(bestFrom, phase) / bestFrom.delta;
      for (let i: number = 1; i < spans.length; ++i) {
        const pair = spans[i]!;
        const arc: IArc = pair[own];
        const share: number = turnFrom(arc, phase) / arc.delta;
        if (share < bestShare) {
          bestShare = share;
          bestFrom = arc;
          bestTo = pair[peer];
        }
      }
      return wrap01(phaseAt(bestTo, arcShare(bestFrom, Math.min(1, bestShare))));
    };
  };
  const meetA: (phase: number) => number = meetOf(0);
  const meetB: (phase: number) => number = meetOf(1);

  // Record claimed strips to reject competing overlapping seam edits.
  claimStrip(claimedStrips, keyA, stripIntervalA);
  claimStrip(claimedStrips, keyB, stripIntervalB);

  const intoB = invertFrame(b.frameInLink);
  const pointIntoB = preparePoint({ position: intoB.translation, rotation: intoB.rotation });
  return {
    path,
    ends: [
      {
        boundary: a, loft: matchA.loft, station: endA.station, starts: startsA, between: betweenA, meet: meetA,
        ...(bendsA && {
          bend: (phase: number) => {
            const own: Sample = endA.sample(phase);
            return bendToward(own, scale(flowOf(own, endB.sample(meetA(phase))), dirA), endA.plane);
          },
        }),
      },
      {
        boundary: b, loft: matchB.loft, station: endB.station, starts: startsB, between: betweenB, meet: meetB,
        ...(b.boundary.cap === "remove" && {
          onto: (phase: number) => pointIntoB(endA.point(meetB(phase))),
        }),
        ...(bendsB && {
          bend: (phase: number) => {
            const own: Sample = endB.sample(phase);
            return bendToward(own, scale(flowOf(endA.sample(meetB(phase)), own), dirB), endB.plane);
          },
        }),
      },
    ],
  };
}

type Sample = ReturnType<ILoftBoundaryEnd["sample"]>;

/** Least cosine between the axis and a surface that a strip can lead across the seam. */
const LEAST_CROSSING: number = 1e-6;

/** Unit-scale phase and overlap rounding bound derived from `weldDistance(1)`. */
const PHASE_ROUNDING: number = weldDistance(1);

/** Degrees of normal-angle rounding from finite-difference unit tangents (`weldDistance(1)` rad -> deg). */
const ANGLE_ROUNDING: number = PHASE_ROUNDING * (180 / Math.PI);

function angleBetween(a: IAutoMovieVector3, b: IAutoMovieVector3): number {
  // The dot product of a rounded unit normal with itself can be below
  // one. Its cross product with itself is zero even in that case.
  return atan2Binary64(length(cross(a, b)), dot(a, b)) * (180 / Math.PI);
}

/** The outward normal of a side once its stations run `along`. */
function normalAlong(
  { ringTangent, stationDerivative, outwardNormal }: Sample,
  along: IAutoMovieVector3,
): IAutoMovieVector3 {
  const turn: number = Math.sign(dot(cross(ringTangent, stationDerivative), outwardNormal));
  return scale(normalize(cross(ringTangent, along)), turn);
}

/** What the slope of a side changes by in its section when its stations run `along`. */
function bendToward(
  { stationDerivative }: Sample,
  along: IAutoMovieVector3,
  { x, y, normal }: ILoftBoundaryEnd["plane"],
): IAutoMovieVector2 {
  const aside: IAutoMovieVector3 = subtract(
    scale(along, dot(stationDerivative, normal) / dot(along, normal)),
    stationDerivative,
  );
  return { x: dot(aside, x), y: dot(aside, y) };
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

  // Fallback when no named marks exist: coarse-to-fine squared-distance search on B for A(0).
  const pA0: IAutoMovieVector3 = endA.point(0);
  const distSqTo = (phase: number): number => {
    const q: IAutoMovieVector3 = endB.point(wrap01(phase));
    const dx: number = pA0.x - q.x;
    const dy: number = pA0.y - q.y;
    const dz: number = pA0.z - q.z;
    return dx * dx + dy * dy + dz * dz;
  };
  let bestBPhase: number = 0;
  let bestDistSq: number = Infinity;
  const coarseCount: number = 16;
  for (let i: number = 0; i < coarseCount; ++i) {
    const p: number = i / coarseCount;
    const d2: number = distSqTo(p);
    if (d2 < bestDistSq) {
      bestDistSq = d2;
      bestBPhase = p;
    }
  }
  let halfStep: number = 1 / coarseCount;
  for (let round: number = 0; round < 4; ++round) {
    const lo: number = bestBPhase - halfStep * 0.5;
    const hi: number = bestBPhase + halfStep * 0.5;
    const dLo: number = distSqTo(lo);
    const dHi: number = distSqTo(hi);
    if (dLo < bestDistSq) {
      bestDistSq = dLo;
      bestBPhase = wrap01(lo);
    }
    if (dHi < bestDistSq) {
      bestDistSq = dHi;
      bestBPhase = wrap01(hi);
    }
    halfStep *= 0.5;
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
    return d > PHASE_ROUNDING ? d : d + 1;
  }
  const d: number = start - end;
  return d > PHASE_ROUNDING ? d : d + 1;
}

/** A span of a ring with its length from the start to each of equal steps of phase. */
interface IArc {
  readonly start: number;
  /** Turns from its start to its end, always above zero. */
  readonly delta: number;
  readonly reverse: boolean;
  readonly lengths: readonly number[];
}

/** Steps of phase in which a span is measured. */
const ARC_STEPS: number = 64;

function measureArc(
  end: ILoftBoundaryEnd,
  start: number,
  stop: number,
  reverse: boolean,
): IArc {
  const delta: number = spanDelta(start, stop, reverse);
  const at = (share: number): number => (reverse ? start - share * delta : start + share * delta);
  const mid: number = at(0.5);
  const lengths: number[] = [0];
  let prev: IAutoMovieVector3 = end.point(start, mid);
  let total: number = 0;
  for (let i: number = 1; i <= ARC_STEPS; ++i) {
    const cur: IAutoMovieVector3 = end.point(at(i / ARC_STEPS), mid);
    total += distance(prev, cur);
    lengths.push(total);
    prev = cur;
  }
  return { start, delta, reverse, lengths };
}

/** The phase that a share of the length of a span lies at. */
function phaseAt({ start, delta, reverse, lengths }: IArc, share: number): number {
  const total: number = lengths.at(-1)!;
  if (total <= 0) return start;
  const target: number = share * total;
  let lo: number = 0;
  let hi: number = ARC_STEPS;
  while (lo + 1 < hi) {
    const mid: number = (lo + hi) >> 1;
    if (lengths[mid]! <= target) lo = mid;
    else hi = mid;
  }
  const segLen: number = lengths[hi]! - lengths[lo]!;
  const localFrac: number = segLen > 0 ? (target - lengths[lo]!) / segLen : 0;
  const t: number = (lo + localFrac) / ARC_STEPS;
  return reverse ? start - t * delta : start + t * delta;
}

/** The share of the length of a span that lies before a share of its phases. */
function arcShare({ lengths }: IArc, share: number): number {
  const total: number = lengths.at(-1)!;
  if (total <= 0) return 0;
  const step: number = Math.min(ARC_STEPS - 1, Math.floor(share * ARC_STEPS));
  const [before, after]: readonly [number, number] = [lengths[step]!, lengths[step + 1]!];
  return (before + (after - before) * (share * ARC_STEPS - step)) / total;
}

/** Turns from the start of a span to a phase, in the direction of the span. */
function turnFrom({ start, reverse }: IArc, phase: number): number {
  return wrap01(reverse ? start - phase : phase - start);
}

/**
 * The arc table maps a length share linearly to phase between successive rows.
 * Split at both tables and both sets of spline knots. On each piece the
 * difference of the two outlines is itself a cubic in the same parameter.
 */
function withinGap(
  left: ILoftBoundaryEnd, a: IArc, right: ILoftBoundaryEnd, b: IArc, limit: number,
): boolean {
  const cuts = new Set([0, 1]);
  for (const [end, arc] of [[left, a], [right, b]] as const) {
    const total = arc.lengths[ARC_STEPS]!;
    for (let i = 1; i <= ARC_STEPS; ++i) {
      const next = arc.lengths[i]!;
      if (!(next > arc.lengths[i - 1]!)) return false;
      cuts.add(next / total);
    }
    // Knots are cyclically ordered. Locate the first one inside this span
    // so a marked ring does not scan all its knots once per mark.
    const { marks } = end;
    const origin = marks[0]!.phase;
    const start = arc.start - Math.floor(arc.start - origin);
    let lo = 0;
    let hi = marks.length;
    while (lo < hi) {
      const mid = (lo + hi) >>> 1;
      if (marks[mid]!.phase < start) lo = mid + 1;
      else hi = mid;
    }
    for (let i = 0; i < marks.length; ++i) {
      const index = (lo + (arc.reverse ? -1 - i : i) + marks.length) % marks.length;
      const phase = marks[index]!.phase;
      const turn = arc.reverse ? start - phase : phase - start;
      const share = (turn < 0 ? turn + 1 : turn) / arc.delta;
      if (share >= 1) break;
      if (share > 0) cuts.add(arcShare(arc, share));
    }
  }
  const sorted = [...cuts].sort((x, y) => x - y);
  let first = a.start;
  let second = b.start;
  for (let i = 1; i < sorted.length; ++i) {
    const nextA = phaseAt(a, sorted[i]!);
    const nextB = phaseAt(b, sorted[i]!);
    const p = left.cubic(first, nextA);
    const q = right.cubic(second, nextB);
    if (!inside(
      subtract(p[0], q[0]), subtract(p[1], q[1]),
      subtract(p[2], q[2]), subtract(p[3], q[3]), 0,
    )) return false;
    first = nextA;
    second = nextB;
  }
  return true;

  // A Bézier curve lies in its control hull. Subdivide an undecided hull
  // by de Casteljau, refusing if a binary64 significand's 53 bits run out.
  function inside(
    p: IAutoMovieVector3, q: IAutoMovieVector3, r: IAutoMovieVector3, s: IAutoMovieVector3,
    depth: number,
  ): boolean {
    if (!(length(p) <= limit && length(s) <= limit)) return false;
    if (length(q) <= limit && length(r) <= limit) return true;
    if (depth >= 53) return false;
    const pq = scale(add(p, q), 0.5);
    const qr = scale(add(q, r), 0.5);
    const rs = scale(add(r, s), 0.5);
    const u = scale(add(pq, qr), 0.5);
    const v = scale(add(qr, rs), 0.5);
    const m = scale(add(u, v), 0.5);
    return inside(p, pq, u, m, depth + 1) && inside(m, v, rs, s, depth + 1);
  }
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
  return w >= 1 - PHASE_ROUNDING ? 0 : w;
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
  const tol: number = weldDistance(
    Math.max(1, Math.abs(candidate[0]), Math.abs(candidate[1])),
  );
  for (const [lo, hi] of existing) {
    if (candidate[0] <= hi + tol && candidate[1] >= lo - tol) return true;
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

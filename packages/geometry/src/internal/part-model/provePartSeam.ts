import type {
  IAutoMovieVector2,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IAutoMovieGeometryPartCompiled } from "../../model/IAutoMovieGeometryPartCompiled";
import { acosBinary64 } from "../binary64/binary64Operations/acosBinary64";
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
      const pointA: IAutoMovieVector3 = endA.point(phaseA, withinA);
      const pointB: IAutoMovieVector3 = endB.point(phaseB, withinB);
      reach = Math.max(reach, length(pointA), length(pointB));
      const sep: number = distance(pointA, pointB);
      if (sep > maxG0) {
        maxG0 = sep;
        worstG0Span = spanIdx;
      }

      (k === 0 ? startsA : betweenA).push(wrap01(phaseA));
      (k === 0 ? startsB : betweenB).push(wrap01(phaseB));

      // Check G1 only on smooth interior samples (k > 0 avoids sharp corners at span endpoints).
      const isCornerEndpoint: boolean = k === 0 && (span.startCornerA || span.startCornerB);
      if (policy.continuity === "G1" && !isCornerEndpoint) {
        const sampleA: Sample = endA.sample(phaseA, withinA);
        const sampleB: Sample = endB.sample(phaseB, withinB);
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
    if (!crosses || left > policy.angle! + 1e-9) {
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

  const meetOf = (own: 0 | 1): ((phase: number) => number) => (phase) => {
    // A phase lies in the one span whose length it does not pass.
    const [[from, to], share] = spans
      .map((pair) => {
        const arc: IArc = pair[own];
        return [[arc, pair[own === 0 ? 1 : 0]], turnFrom(arc, phase) / arc.delta] as const;
      })
      .reduce((best, one) => (one[1] < best[1] ? one : best));
    return wrap01(phaseAt(to, arcShare(from, Math.min(1, share))));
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

function angleBetween(a: IAutoMovieVector3, b: IAutoMovieVector3): number {
  return acosBinary64(Math.max(-1, Math.min(1, dot(a, b)))) * (180 / Math.PI);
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

  // Fallback when no named marks exist: align closest point on B to A(0) and split at corners.
  const pA0: IAutoMovieVector3 = endA.point(0);
  let bestBPhase: number = 0;
  let bestDist: number = Infinity;
  const probeCount: number = 128;
  for (let i: number = 0; i < probeCount; ++i) {
    const p: number = i / probeCount;
    const d: number = distance(pA0, endB.point(p));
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

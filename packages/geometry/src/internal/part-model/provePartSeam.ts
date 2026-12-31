import type {
  IAutoMovieConstructionLoft,
  IAutoMovieVector2,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IAutoMovieGeometryPartCompiled } from "../../model/IAutoMovieGeometryPartCompiled";
import { acosBinary64 } from "../binary64/binary64Operations/acosBinary64";
import { atan2Binary64 } from "../binary64/binary64Operations/atan2Binary64";
import { weldDistance } from "../mesh-topology/weldDistance";
import type { ModelIssues } from "../model-runtime/ModelIssues";
import { measureDoubledPlanarArea } from "../planar-area/measureDoubledPlanarArea";
import { add, cross, distance, dot, length, normalize, scale, subtract } from "../vectors/vector3";
import type { ILoftBoundaryEnd } from "./ILoftBoundaryEnd";
import type { IProvenSeam } from "./IProvenSeam";
import { evaluateLoftBoundaryEnd } from "./evaluateLoftBoundaryEnd";
import { loftMatchesBoundary } from "./loftMatchesBoundary";
import { partRingKey } from "./partRingKey";
import { prepareLoftAxes } from "./prepareLoftAxes";
import { preparePartPlacement } from "./preparePartPlacement";
import { prepareRingPlace } from "./prepareRingPlace";

/**
 * Prove one optional planar G0 or G1 visual seam between two High boundaries that belong to
 * the same rigid link, and say what it asks of the drawing on both sides.
 *
 * @param axisOf The axes that the request has prepared.
 * @returns `null` when both ends are Low, or when a geometric, kinematic, detail or tolerance
 *   proof fails, which is told. Both parts then keep their own drawing here.
 */
export function provePartSeam(
  seam: IAutoMovieGeometryPartCompiled.ISeam,
  detailA: "low" | "high",
  detailB: "low" | "high",
  claimedStrips: Map<string, [number, number][]>,
  issues: ModelIssues,
  axisOf: ReturnType<typeof prepareLoftAxes> = prepareLoftAxes(),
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

  const endA: ILoftBoundaryEnd | null = readEnd("a", a, matchA.loft);
  if (endA === null) return null;
  const endB: ILoftBoundaryEnd | null = readEnd("b", b, matchB.loft);
  if (endB === null) return null;
  const slopes: ReturnType<typeof readSlopes> = policy.continuity === "G1" ? readSlopes(endA, endB) : null;
  if (policy.continuity === "G1" && slopes === null) return null;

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

  const areaA: number = measureDoubledPlanarArea(
    endA.marks.map((m) => project2D(m.point)),
  );
  const areaB: number = measureDoubledPlanarArea(
    endB.marks.map((m) => project2D(m.point)),
  );
  const reverseB: boolean = (areaA > 0) !== (areaB > 0);

  // Align cyclic marks, corners and start phase between A and B.
  const alignment = alignLoopSpans(endA, endB, reverseB, policy.distance);
  if (!alignment.ok) {
    issues.tell("model.drawing", alignment.kind, path, alignment.reason, alignment.value);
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
      if (slopes !== null && !isCornerEndpoint) {
        const sampleA: Sample = slopes.a(phaseA, withinA);
        const sampleB: Sample = slopes.b(phaseB, withinB);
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

  const yieldsA: boolean = a.boundary.strip > 0 && endA.bendable;
  const yieldsB: boolean = b.boundary.strip > 0 && endB.bendable;
  let needStripBlend: boolean = false;
  if (policy.continuity === "G1") {
    const allowedDeg: number = policy.angle!;
    if (maxG1 > allowedDeg + ANGLE_ROUNDING) {
      if (yieldsA || yieldsB) {
        needStripBlend = true;
      } else {
        issues.tell(
          "model.drawing",
          "range",
          path,
          `G1 tangent-plane deviation ${maxG1} deg on span ${worstG1Span} exceeds tolerance ${allowedDeg} deg, and neither side has a strip that can bend.`,
          maxG1,
        );
        return null;
      }
    }
  }

  // Where a strip may bend, both sides take one flow through the seam: the mean of both, or
  // that of the side which must keep its own.
  const bendsA: boolean = needStripBlend && yieldsA;
  const bendsB: boolean = needStripBlend && yieldsB;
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

  const { back: pointIntoB } = preparePartPlacement(b);
  return {
    path,
    ends: [
      {
        boundary: a, loft: matchA.loft, station: endA.station, starts: startsA, between: betweenA, meet: meetA,
        ...(bendsA && slopes !== null && {
          bend: (phase: number) => {
            const own: Sample = slopes.a(phase);
            return bendToward(own, scale(flowOf(own, slopes.b(meetA(phase))), dirA), endA.plane);
          },
        }),
      },
      {
        boundary: b, loft: matchB.loft, station: endB.station, starts: startsB, between: betweenB, meet: meetB,
        ...(b.boundary.cap === "remove" && {
          onto: (phase: number) => pointIntoB(endA.point(meetB(phase))),
        }),
        ...(bendsB && slopes !== null && {
          bend: (phase: number) => {
            const own: Sample = slopes.b(phase);
            return bendToward(own, scale(flowOf(slopes.a(meetB(phase)), own), dirB), endB.plane);
          },
        }),
      },
    ],
  };

  /** The surface slopes of both ends, or `null` with a finding for each end without one. */
  function readSlopes(
    { station: stationA, sample: sampleA }: ILoftBoundaryEnd,
    { station: stationB, sample: sampleB }: ILoftBoundaryEnd,
  ): { readonly a: SampleReader; readonly b: SampleReader } | null {
    const missing = (side: "a" | "b", station: number): void =>
      issues.tell(
        "model.drawing",
        "range",
        [...path, side],
        `The loft axis does not lead across its section plane at station ${station} m, which a G1 seam needs.`,
        station,
      );
    if (sampleA === null) missing("a", stationA);
    if (sampleB === null) missing("b", stationB);
    return sampleA === null || sampleB === null ? null : { a: sampleA, b: sampleB };
  }

  /** Read one side, and tell what refuses it or what its axis warns of. */
  function readEnd(
    side: "a" | "b",
    owner: IAutoMovieGeometryPartCompiled.IBoundary,
    loft: IAutoMovieConstructionLoft,
  ): ILoftBoundaryEnd | null {
    const { boundary, frameInLink } = owner;
    const read = evaluateLoftBoundaryEnd(loft, boundary.loop, boundary.end, frameInLink, axisOf, owner);
    if (!read.ok) {
      issues.tell("model.drawing", "range", [...path, side], read.reason, boundary.loop);
      return null;
    }
    for (const { reason, value, fix } of read.warnings)
      issues.warn("model.drawing", "range", [...path, side], reason,
        typeof value === "number" ? value : null, fix);
    return read.value;
  }
}

type SampleReader = NonNullable<ILoftBoundaryEnd["sample"]>;
type Sample = ReturnType<SampleReader>;

/** Least cosine between the direction across the seam plane and a surface that a strip can lead across it. */
const LEAST_CROSSING: number = 1e-6;

/** Unit-scale phase and overlap rounding bound derived from `weldDistance(1)`. */
const PHASE_ROUNDING: number = weldDistance(1);

/** Degrees by which rounding turns the normal of two unit tangents (`weldDistance(1)` radians). */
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

/** A phase of each ring at which both have one place, and whether each has a corner there. */
interface IMeeting {
  readonly a: number;
  readonly b: number;
  readonly cornerA: boolean;
  readonly cornerB: boolean;
}

/**
 * Divide both rings into spans that lie on one another.
 *
 * Marks that both rings name meet by their names. Every other corner meets the corner of the other
 * ring within the distance of the seam, or else the place that comes nearest to it. A span so
 * never passes a corner, and one piece of each curve covers it. Rings without marks and corners
 * are one span from the place of B that comes nearest to the start of A.
 */
function alignLoopSpans(
  endA: ILoftBoundaryEnd,
  endB: ILoftBoundaryEnd,
  reverseB: boolean,
  allowed: number,
):
  | { readonly ok: true; readonly spans: readonly ISpanPair[] }
  | { readonly ok: false; readonly kind: "conflict" | "range"; readonly reason: string; readonly value: number | null } {
  const refuse = (reason: string) => ({ ok: false, kind: "conflict", reason, value: null }) as const;
  const meetings: IMeeting[] = [];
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
    if (namedA.length !== namedB.length)
      return refuse(`Mismatched boundary mark counts (${namedA.length} vs ${namedB.length}).`);
    const startIdx: number = namedB.findIndex(
      (m) => m.mark === namedA[0]!.mark,
    );
    if (startIdx < 0)
      return refuse(`Missing shared mark "${namedA[0]!.mark}" on peer boundary.`);
    for (const [i, ma] of namedA.entries()) {
      const mb: ILoftBoundaryEnd["marks"][number] = namedB[(startIdx + i) % namedB.length]!;
      if (mb.mark !== ma.mark)
        return refuse(`Cyclic mark order mismatch: expected "${ma.mark}", found "${mb.mark}".`);
      meetings.push({ a: ma.phase, b: mb.phase, cornerA: ma.corner, cornerB: mb.corner });
    }
  }

  const placeA: ReturnType<typeof prepareRingPlace> = prepareRingPlace(endA);
  const placeB: ReturnType<typeof prepareRingPlace> = prepareRingPlace(endB);
  let reach: number = 1;
  for (const end of [endA, endB])
    for (const { point } of end.marks) reach = Math.max(reach, length(point));
  const limit: number = allowed + weldDistance(reach);
  const apart = (gap: number) => ({
    ok: false, kind: "range", value: gap,
    reason: `G0 separation ${gap} m at a corner exceeds tolerance ${allowed} m.`,
  }) as const;
  const metA: ReadonlySet<number> = new Set(meetings.map(({ a }) => a));
  const metB: Set<number> = new Set(meetings.map(({ b }) => b));
  // Corners that follow each other on both rings meet without a search.
  const cornersB: readonly ILoftBoundaryEnd["marks"][number][] = orderedB.filter(
    ({ corner, phase }) => corner && !metB.has(phase),
  );
  let next: number = 0;
  for (const { corner, phase, point } of endA.marks) {
    if (!corner || metA.has(phase)) continue;
    const following: ILoftBoundaryEnd["marks"][number] | undefined = cornersB[next];
    let own: ILoftBoundaryEnd["marks"][number] | undefined =
      following && distance(following.point, point) <= limit ? following : undefined;
    let b: number | undefined = own?.phase;
    if (b === undefined) {
      const found: ReturnType<typeof placeB> = placeB(point);
      if (found.distance > limit) return apart(found.distance);
      own = [endB.marks[found.piece]!, endB.marks[(found.piece + 1) % endB.marks.length]!]
        .filter((mark) => mark.corner && distance(mark.point, point) <= limit)
        .sort((p, q) => distance(p.point, point) - distance(q.point, point))[0];
      b = own?.phase ?? found.phase;
    }
    if (own) {
      // A shifted start needs one lookup. Consecutive corners then take one step each.
      if (own !== following) next = cornersB.indexOf(own);
      next = next + 1 === cornersB.length ? 0 : next + 1;
    }
    metB.add(b);
    meetings.push({ a: phase, b, cornerA: true, cornerB: own !== undefined });
  }
  for (const { phase, point } of cornersB) {
    if (metB.has(phase)) continue;
    const found: ReturnType<typeof placeA> = placeA(point);
    if (found.distance > limit) return apart(found.distance);
    meetings.push({ a: found.phase, b: phase, cornerA: false, cornerB: true });
  }
  if (meetings.length === 0)
    meetings.push({ a: 0, b: placeB(endA.point(0)).phase, cornerA: false, cornerB: false });

  meetings.sort((p, q) => p.a - q.a);
  const spans: readonly ISpanPair[] = meetings.map(({ a, b, cornerA, cornerB }, i): ISpanPair => ({
    aStart: a,
    aEnd: meetings[i + 1]?.a ?? meetings[0]!.a + 1,
    bStart: b,
    bEnd: (meetings[i + 1] ?? meetings[0]!).b,
    startCornerA: cornerA,
    startCornerB: cornerB,
  }));
  // Spans in one order go round each ring once. Two that meet in one place, or turn back, go on.
  const turnsA: number = spans.reduce((sum, { aStart, aEnd }) => sum + spanDelta(aStart, aEnd, false), 0);
  const turnsB: number = spans.reduce((sum, { bStart, bEnd }) => sum + spanDelta(bStart, bEnd, reverseB), 0);
  return Math.max(turnsA, turnsB) > 1.5
    ? refuse("The corners of both boundaries do not follow one another in one order.")
    : { ok: true, spans };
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
      if (next <= arc.lengths[i - 1]!) return false;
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
    if (length(p) > limit || length(s) > limit) return false;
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

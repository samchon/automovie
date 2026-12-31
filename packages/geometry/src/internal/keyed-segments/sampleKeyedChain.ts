import type {
  IAutoMovieKeyedChain,
  IAutoMovieKeyedSegment,
  IAutoMovieVector2,
} from "@automovie/interface";

import { atan2Binary64 } from "../binary64/binary64Operations/atan2Binary64";
import { cosBinary64 } from "../binary64/binary64Operations/cosBinary64";
import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { sinBinary64 } from "../binary64/binary64Operations/sinBinary64";
import { tanBinary64 } from "../binary64/binary64Operations/tanBinary64";
import { orient2d } from "../binary64/orient2d";
import { weldDistance } from "../mesh-topology/weldDistance";
import type { IKeyedSegmentFault } from "./IKeyedSegmentFault";
import type { ISampledKeyedChain } from "./ISampledKeyedChain";
import type { ISampledKeyedSegment } from "./ISampledKeyedSegment";
import { prepareLawExpression } from "./prepareLawExpression";
import { validateLawExpression } from "./validateLawExpression";

const DEG_TO_RAD: number = Math.PI / 180;
/** Sine of the turn below which a corner is straight or folded. */
const STRAIGHT: number = 1e-12;

interface IEdgeRecord {
  readonly a: IAutoMovieVector2;
  readonly b: IAutoMovieVector2;
  readonly minX: number;
  readonly maxX: number;
  readonly minY: number;
  readonly maxY: number;
  readonly edgeIndex: number;
  readonly segmentKey: string;
}

/**
 * Sample an ordered chain of keyed 2D segments into polylines with O(1) key lookup,
 * reporting duplicate keys, disallowed law operators, oversized corner roundings,
 * and self-intersections (with both segment keys and intersection points) while
 * preserving usable geometry.
 */
export function sampleKeyedChain(
  chain: IAutoMovieKeyedChain,
  basePath: readonly (string | number)[] = [],
): ISampledKeyedChain {
  const closed: boolean = chain.closed ?? true;
  const faults: IKeyedSegmentFault[] = [];
  const seenKeys = new Set<string>();
  const rawSpans: {
    readonly key: string;
    readonly index: number;
    readonly round: number | undefined;
    readonly pts: IAutoMovieVector2[];
  }[] = [];

  let cursor: IAutoMovieVector2 = { x: chain.start.x, y: chain.start.y };

  for (let i = 0; i < chain.segments.length; ++i) {
    const seg: IAutoMovieKeyedSegment = chain.segments[i]!;
    const segPath: readonly (string | number)[] = [...basePath, "segments", i];
    const trimmed: string = seg.key.trim();
    if (!trimmed) {
      faults.push({
        kind: "empty-key",
        path: [...segPath, "key"],
        message: `Segment at index ${i} must have a non-empty authored key`,
      });
    } else if (seenKeys.has(seg.key)) {
      faults.push({
        kind: "duplicate-key",
        path: [...segPath, "key"],
        keys: [seg.key],
        message: `Duplicate segment key "${seg.key}" in chain`,
      });
    } else {
      seenKeys.add(seg.key);
    }

    const pts: IAutoMovieVector2[] = sampleSegment(seg, cursor, segPath, faults);
    if (pts.length >= 2) {
      cursor = pts[pts.length - 1]!;
    }
    rawSpans.push({
      key: seg.key,
      index: i,
      round: seg.round,
      pts,
    });
  }

  let reach: number = 0;
  for (const { pts } of rawSpans)
    for (const p of pts) reach = Math.max(reach, Math.abs(p.x), Math.abs(p.y));
  const weld: number = weldDistance(reach);

  // Apply corner roundings between adjacent spans where requested.
  const cornerCount: number = closed
    ? rawSpans.length
    : Math.max(0, rawSpans.length - 1);
  const fillets: (readonly IAutoMovieVector2[] | null)[] = new Array(rawSpans.length).fill(null);

  // Precompute incoming/outgoing setbacks so two corners on the same segment share its length.
  const requestedSetbackEnd: number[] = new Array(rawSpans.length).fill(0);
  const requestedSetbackStart: number[] = new Array(rawSpans.length).fill(0);
  const cornerGeometry: ({
    readonly corner: IAutoMovieVector2;
    readonly uIn: IAutoMovieVector2;
    readonly uOut: IAutoMovieVector2;
    readonly halfTan: number;
    readonly cross: number;
    readonly lenIn: number;
    readonly lenOut: number;
    readonly nextIdx: number;
  } | null)[] = new Array(rawSpans.length).fill(null);

  for (let i = 0; i < cornerCount; ++i) {
    const spanA = rawSpans[i]!;
    const radius: number | undefined = spanA.round;
    if (radius === undefined) continue;
    const segPath: readonly (string | number)[] = [...basePath, "segments", i, "round"];
    // Positive acceptance check rejects non-positive or overflowed rounding radii.
    if (radius > 0 && radius < Infinity) {
      // valid positive radius
    } else {
      faults.push({
        kind: "rounding-overflow",
        path: segPath,
        keys: [spanA.key],
        requested: radius,
        maximum: 0,
        message: `Rounding radius on segment "${spanA.key}" must be positive`,
      });
      continue;
    }
    const nextIdx: number = (i + 1) % rawSpans.length;
    const spanB = rawSpans[nextIdx]!;
    if (spanA.pts.length < 2 || spanB.pts.length < 2) continue;

    const pPrev: IAutoMovieVector2 = spanA.pts[spanA.pts.length - 2]!;
    const corner: IAutoMovieVector2 = spanA.pts[spanA.pts.length - 1]!;
    const pNext: IAutoMovieVector2 = spanB.pts[1]!;

    const dxIn: number = pPrev.x - corner.x;
    const dyIn: number = pPrev.y - corner.y;
    const lenIn: number = hypotBinary64(dxIn, dyIn);

    const dxOut: number = pNext.x - corner.x;
    const dyOut: number = pNext.y - corner.y;
    const lenOut: number = hypotBinary64(dxOut, dyOut);

    if (lenIn <= weld || lenOut <= weld) {
      faults.push({
        kind: "rounding-overflow",
        path: segPath,
        keys: [spanA.key, spanB.key],
        requested: radius,
        maximum: 0,
        message: `Adjoining segment at corner "${spanA.key}" -> "${spanB.key}" has zero length for rounding`,
      });
      continue;
    }

    const uIn: IAutoMovieVector2 = { x: dxIn / lenIn, y: dyIn / lenIn };
    const uOut: IAutoMovieVector2 = { x: dxOut / lenOut, y: dyOut / lenOut };
    const dotVal: number = Math.max(-1, Math.min(1, uIn.x * uOut.x + uIn.y * uOut.y));
    const crossVal: number = uIn.x * uOut.y - uIn.y * uOut.x;
    if (Math.abs(crossVal) <= STRAIGHT) {
      // Straight or 180-degree corner: no fillet arc needed unless radius > 0 on foldback.
      if (dotVal > 0) {
        faults.push({
          kind: "rounding-overflow",
          path: segPath,
          keys: [spanA.key, spanB.key],
          requested: radius,
          maximum: 0,
          message: `Rounding radius ${radius} m cannot fit a folded corner between "${spanA.key}" and "${spanB.key}"`,
        });
      }
      continue;
    }

    const theta: number = Math.abs(atan2Binary64(Math.abs(crossVal), dotVal));
    const halfTan: number = tanBinary64(theta / 2);
    const setback: number = radius / halfTan;
    requestedSetbackEnd[i] = setback;
    requestedSetbackStart[nextIdx] = setback;
    cornerGeometry[i] = {
      corner,
      uIn,
      uOut,
      halfTan,
      cross: crossVal,
      lenIn,
      lenOut,
      nextIdx,
    };
  }

  for (let i = 0; i < cornerCount; ++i) {
    const geom = cornerGeometry[i];
    if (!geom) continue;
    const spanA = rawSpans[i]!;
    const spanB = rawSpans[geom.nextIdx]!;
    const radius: number = spanA.round!;
    const setback: number = requestedSetbackEnd[i]!;

    // Available edge lengths accounting for a rounding at the opposite end of each edge.
    const availIn: number =
      spanA.pts.length === 2
        ? geom.lenIn - requestedSetbackStart[i]!
        : geom.lenIn;
    const availOut: number =
      spanB.pts.length === 2
        ? geom.lenOut - requestedSetbackEnd[geom.nextIdx]!
        : geom.lenOut;
    const maxSetback: number = Math.max(0, Math.min(availIn, availOut));
    const maxRadius: number = maxSetback * geom.halfTan;

    if (setback > maxSetback + weld) {
      faults.push({
        kind: "rounding-overflow",
        path: [...basePath, "segments", i, "round"],
        keys: [spanA.key, spanB.key],
        requested: radius,
        maximum: maxRadius,
        message: `Rounding radius ${radius} m exceeds maximum ${maxRadius} m allowed by segments "${spanA.key}" and "${spanB.key}"`,
      });
      continue;
    }

    // Build smooth circular fillet arc tangent to both edges.
    const tIn: IAutoMovieVector2 = {
      x: geom.corner.x + geom.uIn.x * setback,
      y: geom.corner.y + geom.uIn.y * setback,
    };
    const tOut: IAutoMovieVector2 = {
      x: geom.corner.x + geom.uOut.x * setback,
      y: geom.corner.y + geom.uOut.y * setback,
    };
    const bisX: number = geom.uIn.x + geom.uOut.x;
    const bisY: number = geom.uIn.y + geom.uOut.y;
    const bisLen: number = hypotBinary64(bisX, bisY);
    const centerDist: number = hypotBinary64(radius, setback);
    const center: IAutoMovieVector2 = {
      x: geom.corner.x + (bisX / bisLen) * centerDist,
      y: geom.corner.y + (bisY / bisLen) * centerDist,
    };
    const startAngle: number = atan2Binary64(tIn.y - center.y, tIn.x - center.x);
    const endAngle: number = atan2Binary64(tOut.y - center.y, tOut.x - center.x);
    let sweep: number = endAngle - startAngle;
    while (sweep <= -Math.PI) sweep += 2 * Math.PI;
    while (sweep > Math.PI) sweep -= 2 * Math.PI;
    const steps: number = Math.max(4, Math.ceil(Math.abs(sweep) / (Math.PI / 9)));
    const arcPts: IAutoMovieVector2[] = [tIn];
    for (let s = 1; s < steps; ++s) {
      const a: number = startAngle + (sweep * s) / steps;
      arcPts.push({
        x: center.x + radius * cosBinary64(a),
        y: center.y + radius * sinBinary64(a),
      });
    }
    arcPts.push(tOut);

    // Trim endpoints of spanA and spanB to meet the fillet tangents.
    spanA.pts[spanA.pts.length - 1] = tIn;
    spanB.pts[0] = tOut;
    fillets[i] = arcPts;
  }

  // Assemble flattened chain points and O(1) key lookup table.
  const allPoints: IAutoMovieVector2[] = [];
  const sampledSegments: ISampledKeyedSegment[] = [];
  const byKey = new Map<string, ISampledKeyedSegment>();

  for (let i = 0; i < rawSpans.length; ++i) {
    const span = rawSpans[i]!;
    const fillet = fillets[i];
    const segPts: IAutoMovieVector2[] = fillet
      ? [...span.pts, ...fillet.slice(1)]
      : [...span.pts];
    const startIndex: number = allPoints.length;
    if (allPoints.length === 0) {
      for (const p of segPts) allPoints.push(p);
    } else {
      for (let k = 1; k < segPts.length; ++k) allPoints.push(segPts[k]!);
    }
    const endIndex: number = Math.max(startIndex, allPoints.length - 1);
    const record: ISampledKeyedSegment = {
      key: span.key,
      index: span.index,
      startIndex,
      endIndex,
      points: segPts,
    };
    sampledSegments.push(record);
    if (span.key.trim() && !byKey.has(span.key)) {
      byKey.set(span.key, record);
    }
  }

  // Detect self-intersections via x-sorted sweep line + exact orient2d certification.
  const edges: IEdgeRecord[] = [];
  for (const seg of sampledSegments) {
    for (let k = 0; k + 1 < seg.points.length; ++k) {
      const a: IAutoMovieVector2 = seg.points[k]!;
      const b: IAutoMovieVector2 = seg.points[k + 1]!;
      if (hypotBinary64(b.x - a.x, b.y - a.y) <= weld) continue;
      edges.push({
        a,
        b,
        minX: a.x < b.x ? a.x : b.x,
        maxX: a.x > b.x ? a.x : b.x,
        minY: a.y < b.y ? a.y : b.y,
        maxY: a.y > b.y ? a.y : b.y,
        edgeIndex: edges.length,
        segmentKey: seg.key,
      });
    }
  }

  const totalEdges: number = edges.length;
  const sortedEdges: readonly IEdgeRecord[] = [...edges].sort(
    (u, v) => u.minX - v.minX || u.edgeIndex - v.edgeIndex,
  );
  let reportedPairs: Set<string> | undefined;

  for (let i = 0; i < sortedEdges.length; ++i) {
    const e1: IEdgeRecord = sortedEdges[i]!;
    for (let j = i + 1; j < sortedEdges.length; ++j) {
      const e2: IEdgeRecord = sortedEdges[j]!;
      if (e2.minX > e1.maxX + weld) break;
      if (e2.minY > e1.maxY + weld || e2.maxY < e1.minY - weld) continue;

      const diff: number = Math.abs(e1.edgeIndex - e2.edgeIndex);
      if (diff <= 1) continue;
      if (closed && totalEdges >= 3 && diff === totalEdges - 1) continue;

      const hit: IAutoMovieVector2 | null = segmentIntersection(e1.a, e1.b, e2.a, e2.b, weld);
      if (hit === null) continue;

      const first: IEdgeRecord = e1.edgeIndex < e2.edgeIndex ? e1 : e2;
      const second: IEdgeRecord = e1.edgeIndex < e2.edgeIndex ? e2 : e1;
      const pairTag: string = `${first.segmentKey}\0${second.segmentKey}\0${first.edgeIndex}\0${second.edgeIndex}`;
      if (reportedPairs?.has(pairTag)) continue;
      reportedPairs ??= new Set();
      reportedPairs.add(pairTag);

      faults.push({
        kind: "self-intersection",
        path: basePath,
        keys: [first.segmentKey, second.segmentKey],
        point: hit,
        message: `Outline crosses itself between segments "${first.segmentKey}" and "${second.segmentKey}" at (${hit.x}, ${hit.y})`,
      });
    }
  }

  return {
    points: closed && allPoints.length > 1 && samePoint(allPoints[0]!, allPoints[allPoints.length - 1]!, weld)
      ? allPoints.slice(0, -1)
      : allPoints,
    closed,
    segments: sampledSegments,
    byKey,
    faults,
  };
}

function sampleSegment(
  seg: IAutoMovieKeyedSegment,
  start: IAutoMovieVector2,
  segPath: readonly (string | number)[],
  faults: IKeyedSegmentFault[],
): IAutoMovieVector2[] {
  if (seg.type === "line") {
    return [start, { x: seg.to.x, y: seg.to.y }];
  }
  if (seg.type === "arc") {
    const rx: number = seg.radii.x;
    const ry: number = seg.radii.y;
    if (rx > 0 && ry > 0) {
      // valid positive semi-axes
    } else {
      faults.push({
        kind: "invalid-parameter",
        path: [...segPath, "radii"],
        keys: [seg.key],
        message: `Arc segment "${seg.key}" requires positive radii`,
      });
      return [start];
    }
    const sweepDeg: number = seg.to - seg.from;
    const steps: number =
      seg.segments !== undefined && seg.segments >= 1
        ? Math.floor(seg.segments)
        : Math.max(4, Math.ceil(Math.abs(sweepDeg) / 15));
    const pts: IAutoMovieVector2[] = [];
    for (let s = 0; s <= steps; ++s) {
      const rad: number = (seg.from + (sweepDeg * s) / steps) * DEG_TO_RAD;
      pts.push({
        x: seg.center.x + rx * cosBinary64(rad),
        y: seg.center.y + ry * sinBinary64(rad),
      });
    }
    return pts;
  }

  // Parametric law of one parameter.
  const lawFaults: IKeyedSegmentFault[] = [
    ...validateLawExpression(seg.x, seg.parameter, [...segPath, "x"], seg.key),
    ...validateLawExpression(seg.y, seg.parameter, [...segPath, "y"], seg.key),
  ];
  faults.push(...lawFaults);
  const steps: number =
    seg.segments !== undefined && seg.segments >= 1 ? Math.floor(seg.segments) : 16;
  const unit: "rad" | "deg" = seg.angleUnit ?? "rad";
  const evalX = prepareLawExpression(seg.x, seg.parameter, unit);
  const evalY = prepareLawExpression(seg.y, seg.parameter, unit);
  const pts: IAutoMovieVector2[] = [];
  for (let s = 0; s <= steps; ++s) {
    const t: number = seg.from + ((seg.to - seg.from) * s) / steps;
    const x: number = evalX(t);
    const y: number = evalY(t);
    // Guard evaluated law coordinates against arithmetic overflow or domain failure.
    if (Math.abs(x) < Infinity && Math.abs(y) < Infinity) {
      pts.push({ x, y });
    } else {
      faults.push({
        kind: "invalid-parameter",
        path: segPath,
        keys: [seg.key],
        message: `Parametric law on segment "${seg.key}" evaluated outside finite coordinates at ${seg.parameter}=${t}`,
      });
      break;
    }
  }
  return pts.length >= 2 ? pts : [start];
}

function samePoint(a: IAutoMovieVector2, b: IAutoMovieVector2, weld: number): boolean {
  return Math.abs(a.x - b.x) <= weld && Math.abs(a.y - b.y) <= weld;
}

function segmentIntersection(
  a: IAutoMovieVector2,
  b: IAutoMovieVector2,
  c: IAutoMovieVector2,
  d: IAutoMovieVector2,
  weld: number,
): IAutoMovieVector2 | null {
  const o1: number = orient2d(a.x, a.y, b.x, b.y, c.x, c.y);
  const o2: number = orient2d(a.x, a.y, b.x, b.y, d.x, d.y);
  const o3: number = orient2d(c.x, c.y, d.x, d.y, a.x, a.y);
  const o4: number = orient2d(c.x, c.y, d.x, d.y, b.x, b.y);

  const straddles1: boolean = (o1 > 0 && o2 < 0) || (o1 < 0 && o2 > 0);
  const straddles2: boolean = (o3 > 0 && o4 < 0) || (o3 < 0 && o4 > 0);
  if (straddles1 && straddles2) {
    const denom: number = (b.x - a.x) * (d.y - c.y) - (b.y - a.y) * (d.x - c.x);
    if (denom === 0) return null;
    const t: number = ((c.x - a.x) * (d.y - c.y) - (c.y - a.y) * (d.x - c.x)) / denom;
    return {
      x: a.x + t * (b.x - a.x),
      y: a.y + t * (b.y - a.y),
    };
  }

  // Endpoint-on-segment touch between non-adjacent edges.
  if (o1 === 0 && onSegment(a, b, c, weld)) return c;
  if (o2 === 0 && onSegment(a, b, d, weld)) return d;
  if (o3 === 0 && onSegment(c, d, a, weld)) return a;
  if (o4 === 0 && onSegment(c, d, b, weld)) return b;
  return null;
}

function onSegment(
  a: IAutoMovieVector2,
  b: IAutoMovieVector2,
  p: IAutoMovieVector2,
  weld: number,
): boolean {
  return (
    p.x >= Math.min(a.x, b.x) - weld &&
    p.x <= Math.max(a.x, b.x) + weld &&
    p.y >= Math.min(a.y, b.y) - weld &&
    p.y <= Math.max(a.y, b.y) + weld
  );
}

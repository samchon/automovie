import type {
  IAutoMovieContourLoft64,
  IAutoMovieNearestContourIntervals64,
} from "@automovie/interface";

interface ILoopPolyline {
  /** Flat sampled points `[x0, y0, z0, ...]`. */
  readonly pts: Float64Array;
  /** Edge vectors `[dx0, dy0, dz0, ...]` and squared lengths `[lenSq0, ...]`. */
  readonly dx: Float64Array;
  readonly dy: Float64Array;
  readonly dz: Float64Array;
  readonly invLenSq: Float64Array;
  readonly count: number;
}

/** Sample a loop's cubic spans directly into flat typed arrays with precomputed edges. */
function sampleLoopPolyline(
  loop: IAutoMovieContourLoft64.ISectionLoop,
  samples: number,
): ILoopPolyline {
  const spans = loop.curve.spans;
  const count: number = spans.length * samples;
  const pts: Float64Array = new Float64Array(count * 3);
  let out: number = 0;
  for (let sIdx: number = 0; sIdx < spans.length; ++sIdx) {
    const span = spans[sIdx]!;
    const p0 = span[0]!;
    const p1 = span[1]!;
    const p2 = span[2]!;
    const p3 = span[3]!;
    for (let i: number = 0; i < samples; ++i) {
      if (i === 0) {
        pts[out++] = p0[0];
        pts[out++] = p0[1];
        pts[out++] = p0[2];
      } else {
        const t: number = i / samples;
        const s: number = 1 - t;
        const s2: number = s * s;
        const t2: number = t * t;
        const b0: number = s2 * s;
        const b1: number = 3 * s2 * t;
        const b2: number = 3 * s * t2;
        const b3: number = t2 * t;
        pts[out++] = b0 * p0[0] + b1 * p1[0] + b2 * p2[0] + b3 * p3[0];
        pts[out++] = b0 * p0[1] + b1 * p1[1] + b2 * p2[1] + b3 * p3[1];
        pts[out++] = b0 * p0[2] + b1 * p1[2] + b2 * p2[2] + b3 * p3[2];
      }
    }
  }
  const dx: Float64Array = new Float64Array(count);
  const dy: Float64Array = new Float64Array(count);
  const dz: Float64Array = new Float64Array(count);
  const invLenSq: Float64Array = new Float64Array(count);
  for (let i: number = 0; i < count; ++i) {
    const o0: number = i * 3;
    const o1: number = (i + 1 === count ? 0 : i + 1) * 3;
    const ex: number = pts[o1]! - pts[o0]!;
    const ey: number = pts[o1 + 1]! - pts[o0 + 1]!;
    const ez: number = pts[o1 + 2]! - pts[o0 + 2]!;
    dx[i] = ex;
    dy[i] = ey;
    dz[i] = ez;
    const lenSq: number = ex * ex + ey * ey + ez * ez;
    invLenSq[i] = lenSq > 0 ? 1 / lenSq : 0;
  }
  return { pts, dx, dy, dz, invLenSq, count };
}

/**
 * Join each loop to its nearest unused loop of the same winding on the next
 * section, closest pair first. A loop left alone is an unsupported group.
 */
export function nearestContourIntervals64(
  input: IAutoMovieNearestContourIntervals64,
): IAutoMovieContourLoft64.IInterval[] {
  const { sections, events, samples }: IAutoMovieNearestContourIntervals64 =
    input;
  // Bucket events by (beforeMm, afterMm) once instead of rescanning all events per interval.
  const eventsByBracket: Map<string, IAutoMovieContourLoft64.IEvent[]> =
    new Map();
  for (let i: number = 0; i < events.length; ++i) {
    const event: IAutoMovieContourLoft64.IEvent = events[i]!;
    const key: string = `${event.beforeMm}:${event.afterMm}`;
    let bucket = eventsByBracket.get(key);
    if (bucket === undefined) {
      bucket = [];
      eventsByBracket.set(key, bucket);
    }
    bucket.push(event);
  }
  // Sample each loop lazily only when an unpaired same-winding candidate pair needs distance.
  const polylines: (ILoopPolyline | undefined)[][] = sections.map(
    ({ loops }: IAutoMovieContourLoft64.ISection): (ILoopPolyline | undefined)[] =>
      new Array<ILoopPolyline | undefined>(loops.length),
  );
  const polylineAt = (secIdx: number, loopIdx: number): ILoopPolyline => {
    const row = polylines[secIdx]!;
    let poly: ILoopPolyline | undefined = row[loopIdx];
    if (poly === undefined) {
      poly = sampleLoopPolyline(sections[secIdx]!.loops[loopIdx]!, samples);
      row[loopIdx] = poly;
    }
    return poly;
  };
  const out: IAutoMovieContourLoft64.IInterval[] = new Array(
    Math.max(0, sections.length - 1),
  );
  for (let k: number = 0; k + 1 < sections.length; ++k) {
    const below: IAutoMovieContourLoft64.ISection = sections[k]!;
    const above: IAutoMovieContourLoft64.ISection = sections[k + 1]!;
    const bucket =
      eventsByBracket.get(`${below.coordinateMm}:${above.coordinateMm}`) ?? [];
    const groups: IAutoMovieContourLoft64.IIncidenceGroup[] = new Array(
      bucket.length,
    );
    const usedBelow: Set<number> = new Set();
    const usedAbove: Set<number> = new Set();
    for (let ei: number = 0; ei < bucket.length; ++ei) {
      const ev = bucket[ei]!;
      groups[ei] = {
        before: ev.before,
        after: ev.after,
        supported: true,
        reason: null,
      };
      for (let bi: number = 0; bi < ev.before.length; ++bi)
        usedBelow.add(ev.before[bi]!);
      for (let ai: number = 0; ai < ev.after.length; ++ai)
        usedAbove.add(ev.after[ai]!);
    }
    const pairs: { i: number; j: number; distance: number }[] = [];
    for (let i: number = 0; i < below.loops.length; ++i) {
      if (usedBelow.has(i)) continue;
      const winding: number = below.loops[i]!.winding;
      for (let j: number = 0; j < above.loops.length; ++j) {
        if (usedAbove.has(j) || above.loops[j]!.winding !== winding) continue;
        pairs.push({
          i,
          j,
          distance: separation(polylineAt(k, i), polylineAt(k + 1, j)),
        });
      }
    }
    pairs.sort((a, b): number => a.distance - b.distance);
    for (let pi: number = 0; pi < pairs.length; ++pi) {
      const { i, j } = pairs[pi]!;
      if (usedBelow.has(i) || usedAbove.has(j)) continue;
      usedBelow.add(i);
      usedAbove.add(j);
      groups.push({ before: [i], after: [j], supported: true, reason: null });
    }
    const reason: string =
      "No loop of the same winding is left on the other section";
    for (let i: number = 0; i < below.loops.length; ++i)
      if (!usedBelow.has(i))
        groups.push({ before: [i], after: [], supported: false, reason });
    for (let j: number = 0; j < above.loops.length; ++j)
      if (!usedAbove.has(j))
        groups.push({ before: [], after: [j], supported: false, reason });
    out[k] = {
      beforeMm: below.coordinateMm,
      afterMm: above.coordinateMm,
      groups,
    };
  }
  return out;
}

/** Mean distance of either loop's points from the other's closed polyline. */
function separation(a: ILoopPolyline, b: ILoopPolyline): number {
  return (directed(a, b) + directed(b, a)) / 2;
}

function directed(from: ILoopPolyline, to: ILoopPolyline): number {
  const fromPts: Float64Array = from.pts;
  const fromCount: number = from.count;
  const toPts: Float64Array = to.pts;
  const toDx: Float64Array = to.dx;
  const toDy: Float64Array = to.dy;
  const toDz: Float64Array = to.dz;
  const toInvLenSq: Float64Array = to.invLenSq;
  const toCount: number = to.count;
  let sum: number = 0;
  for (let fi: number = 0; fi < fromCount; ++fi) {
    const fo: number = fi * 3;
    const px: number = fromPts[fo]!;
    const py: number = fromPts[fo + 1]!;
    const pz: number = fromPts[fo + 2]!;
    let nearestSq: number = Infinity;
    for (let ti: number = 0; ti < toCount; ++ti) {
      const toOff: number = ti * 3;
      const rx: number = px - toPts[toOff]!;
      const ry: number = py - toPts[toOff + 1]!;
      const rz: number = pz - toPts[toOff + 2]!;
      const inv: number = toInvLenSq[ti]!;
      let distSq: number;
      if (inv === 0) {
        distSq = rx * rx + ry * ry + rz * rz;
      } else {
        const ex: number = toDx[ti]!;
        const ey: number = toDy[ti]!;
        const ez: number = toDz[ti]!;
        let t: number = (rx * ex + ry * ey + rz * ez) * inv;
        if (t < 0) t = 0;
        else if (t > 1) t = 1;
        const cx: number = rx - t * ex;
        const cy: number = ry - t * ey;
        const cz: number = rz - t * ez;
        distSq = cx * cx + cy * cy + cz * cz;
      }
      if (distSq < nearestSq) nearestSq = distSq;
    }
    sum += Math.sqrt(nearestSq);
  }
  return sum / fromCount;
}

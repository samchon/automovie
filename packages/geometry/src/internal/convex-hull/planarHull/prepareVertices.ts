import { prepareSortedPlanarHull } from "../prepareSortedPlanarHull";

/** Minimum point count before O(N) ring/star/Akl-Toussaint pre-filtering pays for itself. */
const FAST_PATH_MIN: number = 16;

/**
 * Relative error factor bounding four subtractions, two products and one difference in a 2D
 * cross product (Higham / Shewchuk error bound, rounded up conservatively to 64 ulp).
 */
const SIGN_MARGIN: number = 64 * Number.EPSILON;

/**
 * Prepare the walk of the counter-clockwise boundary of projected points.
 * Sorting uses
 * the first coordinate then the second. Straight runs retain their endpoints
 * and the chosen records keep all of their original fields and identities.
 * Coordinates must be finite. Callers admit duplicates and choose
 * tolerances.
 *
 * Uses a three-tier fast path for `N >= 16`:
 * 1. Single-pass `O(N)` detection of already lexicographically sorted inputs
 *    and strictly convex CCW/CW cyclic rings (zero sort, zero stack).
 * 2. Certified `O(N)` star-shaped simple-polygon detection with Melkman's
 *    deque hull (zero sort on concave polar contours, `O(1)` exit on unordered
 *    clouds).
 * 3. Conservative Akl-Toussaint 8-extreme-point octagon filter rejecting only
 *    strictly interior points outside a certified rounding margin before
 *    sorting survivors and running Andrew's monotone chain.
 *
 * @param x First planar coordinate key.
 * @param y Second planar coordinate key.
 * @returns A reader of the ordered boundary of points of one coordinate frame
 *   and unit, with no closing copy of the first vertex.
 */
export function prepareVertices<
  X extends string | number,
  Y extends string | number,
>(
  x: X,
  y: Y,
): <Point extends Readonly<Record<X | Y, number>>>(
  points: readonly Point[],
) => Point[] {
  const walk: <Point extends Readonly<Record<X | Y, number>>>(
    sorted: readonly Point[],
  ) => Point[] = prepareSortedPlanarHull(x, y);

  function sortAndWalk<Point extends Readonly<Record<X | Y, number>>>(
    points: readonly Point[],
  ): Point[] {
    const sorted: Point[] = [...points].sort(
      (a: Point, b: Point): number => a[x] - b[x] || a[y] - b[y],
    );
    return walk(sorted);
  }

  /**
   * Certify in one pass whether `points` forms a strictly star-shaped simple
   * polygon of winding number 1 around `(cx, cy)`. Exits on the first failure.
   */
  function detectStarDirection<Point extends Readonly<Record<X | Y, number>>>(
    points: readonly Point[],
    cx: number,
    cy: number,
    x0: number,
    y0: number,
  ): 1 | -1 | 0 {
    const n: number = points.length;
    const dx0: number = x0 - cx;
    const dy0: number = y0 - cy;
    // Differences from a far-apart bounding box center can overflow binary64.
    const startBounded: boolean =
      Math.abs(dx0) < Infinity &&
      Math.abs(dy0) < Infinity &&
      (dx0 !== 0 || dy0 !== 0);
    if (!startBounded) return 0;

    let dx: number = dx0;
    let dy: number = dy0;
    let half: number = dy < 0 || (dy === 0 && dx < 0) ? 1 : 0;
    let dir: 1 | -1 | 0 = 0;
    let crossings: number = 0;

    for (let i: number = 0; i < n; ++i) {
      let dxNext: number;
      let dyNext: number;
      if (i + 1 < n) {
        const next: Point = points[i + 1]!;
        dxNext = next[x] - cx;
        dyNext = next[y] - cy;
      } else {
        dxNext = dx0;
        dyNext = dy0;
      }
      const cross: number = dx * dyNext - dy * dxNext;
      const margin: number =
        SIGN_MARGIN *
        (Math.abs(dx) * Math.abs(dyNext) + Math.abs(dy) * Math.abs(dxNext));
      if (dir === 0) {
        if (cross > margin && cross < Infinity) dir = 1;
        else if (cross < -margin && cross > -Infinity) dir = -1;
        else return 0;
      } else {
        const sameSign: boolean =
          dir === 1
            ? cross > margin && cross < Infinity
            : cross < -margin && cross > -Infinity;
        if (!sameSign) return 0;
      }
      const halfNext: number =
        dyNext < 0 || (dyNext === 0 && dxNext < 0) ? 1 : 0;
      if (dir === 1 ? half === 1 && halfNext === 0 : half === 0 && halfNext === 1) {
        ++crossings;
        if (crossings > 1) return 0;
      }
      dx = dxNext;
      dy = dyNext;
      half = halfNext;
    }
    return crossings === 1 ? dir : 0;
  }

  /**
   * Compute the exact CCW convex hull of a certified star-shaped simple polygon
   * in `O(N)` time via Melkman's deque algorithm (Melkman 1987), rotated to the
   * unique global lexicographic minimum. Returns `null` on any floating-point
   * degeneracy so the caller falls back cleanly.
   */
  function melkmanHull<Point extends Readonly<Record<X | Y, number>>>(
    points: readonly Point[],
    minIdx: number,
    dir: 1 | -1,
  ): Point[] | null {
    const n: number = points.length;
    const order: Int32Array = new Int32Array(n);
    const xs: Float64Array = new Float64Array(n);
    const ys: Float64Array = new Float64Array(n);
    // Walk in certified CCW order with k = 0 as predecessor of minIdx, k = 1 as minIdx, k = 2 as successor.
    for (let k: number = 0; k < n; ++k) {
      const raw: number = minIdx + dir * (k - 1);
      const idx: number = raw < 0 ? raw + n : raw >= n ? raw - n : raw;
      order[k] = idx;
      const p: Point = points[idx]!;
      xs[k] = p[x];
      ys[k] = p[y];
    }

    function crossIdx(o: number, a: number, b: number): number {
      return (
        (xs[a]! - xs[o]!) * (ys[b]! - ys[o]!) -
        (ys[a]! - ys[o]!) * (xs[b]! - xs[o]!)
      );
    }

    function onSegmentBox(a: number, b: number, k: number): boolean {
      const ax: number = xs[a]!;
      const ay: number = ys[a]!;
      const bx: number = xs[b]!;
      const by: number = ys[b]!;
      const kx: number = xs[k]!;
      const ky: number = ys[k]!;
      return (
        kx >= Math.min(ax, bx) &&
        kx <= Math.max(ax, bx) &&
        ky >= Math.min(ay, by) &&
        ky <= Math.max(ay, by)
      );
    }

    const firstTurn: number = crossIdx(0, 1, 2);
    // Extreme coordinates can overflow cross products.
    const validFirst: boolean = firstTurn > 0 && firstTurn < Infinity;
    if (!validFirst) return null;

    const deque: Int32Array = new Int32Array(2 * n + 2);
    let bot: number = n;
    let top: number = n + 3;
    deque[bot] = 2;
    deque[bot + 1] = 0;
    deque[bot + 2] = 1;
    deque[bot + 3] = 2;

    for (let k: number = 3; k < n; ++k) {
      const tTop: number = crossIdx(deque[top - 1]!, deque[top]!, k);
      const tBot: number = crossIdx(deque[bot]!, deque[bot + 1]!, k);
      if (tTop > 0 && tBot > 0) continue;
      if (tTop >= 0 && tBot >= 0) {
        const insideTop: boolean =
          tTop > 0 || onSegmentBox(deque[top - 1]!, deque[top]!, k);
        const insideBot: boolean =
          tBot > 0 || onSegmentBox(deque[bot]!, deque[bot + 1]!, k);
        if (insideTop && insideBot) continue;
      }
      while (top > bot && crossIdx(deque[top - 1]!, deque[top]!, k) <= 0)
        --top;
      deque[++top] = k;
      while (top > bot && crossIdx(k, deque[bot]!, deque[bot + 1]!) <= 0)
        ++bot;
      deque[--bot] = k;
    }

    const count: number = top - bot;
    if (count < 3) return null;

    let minPos: number = -1;
    for (let j: number = 0; j < count; ++j) {
      const prev: number = deque[bot + (j === 0 ? count - 1 : j - 1)]!;
      const curr: number = deque[bot + j]!;
      const next: number = deque[bot + (j + 1 < count ? j + 1 : 0)]!;
      const c: number = crossIdx(prev, curr, next);
      // Verify strict convexity and boundedness of every closing seam turn.
      const strictTurn: boolean = c > 0 && c < Infinity;
      if (!strictTurn) return null;
      if (curr === 1) minPos = j;
    }
    if (minPos < 0) return null;

    const out: Point[] = new Array<Point>(count);
    for (let j: number = 0; j < count; ++j) {
      const slot: number = bot + ((minPos + j) % count);
      out[j] = points[order[deque[slot]!]!]!;
    }
    return out;
  }

  return <Point extends Readonly<Record<X | Y, number>>>(
    points: readonly Point[],
  ): Point[] => {
    const n: number = points.length;
    if (n < 2) return [...points];
    if (n < FAST_PATH_MIN) return sortAndWalk(points);

    const p0: Point = points[0]!;
    const p1: Point = points[1]!;
    const pLast: Point = points[n - 1]!;
    const x0: number = p0[x];
    const y0: number = p0[y];
    const x1: number = p1[x];
    const y1: number = p1[y];
    const xLast: number = pLast[x];
    const yLast: number = pLast[y];

    let isLexSorted: boolean = true;
    let allLeft: boolean = true;
    let allRight: boolean = true;
    let lexMinCount: number = 0;
    let lexMinIdx: number = 0;

    let gMinX: number = x0;
    let gMinY: number = y0;
    let gMinIdx: number = 0;
    let gMinUnique: boolean = true;

    let minX: number = x0;
    let maxX: number = x0;
    let minY: number = y0;
    let maxY: number = y0;
    let iMinX: number = 0;
    let iMaxX: number = 0;
    let iMinY: number = 0;
    let iMaxY: number = 0;

    const sum0: number = x0 + y0;
    const diff0: number = x0 - y0;
    // Sums or differences of extreme coordinates can overflow binary64.
    let sumsBounded: boolean =
      Math.abs(sum0) < Infinity && Math.abs(diff0) < Infinity;
    let minSum: number = sum0;
    let maxSum: number = sum0;
    let minDiff: number = diff0;
    let maxDiff: number = diff0;
    let iMinSum: number = 0;
    let iMaxSum: number = 0;
    let iMinDiff: number = 0;
    let iMaxDiff: number = 0;

    let prevX: number = xLast;
    let prevY: number = yLast;
    let currX: number = x0;
    let currY: number = y0;

    for (let i: number = 0; i < n; ++i) {
      let nextX: number;
      let nextY: number;
      const nextIdx: number = i + 1;
      if (nextIdx === 1) {
        nextX = x1;
        nextY = y1;
      } else if (nextIdx === n - 1) {
        nextX = xLast;
        nextY = yLast;
      } else if (nextIdx < n) {
        const nextPoint: Point = points[nextIdx]!;
        nextX = nextPoint[x];
        nextY = nextPoint[y];
      } else {
        nextX = x0;
        nextY = y0;
      }

      if (i > 0) {
        if (isLexSorted && (prevX > currX || (prevX === currX && prevY > currY)))
          isLexSorted = false;
        if (currX < gMinX || (currX === gMinX && currY < gMinY)) {
          gMinX = currX;
          gMinY = currY;
          gMinIdx = i;
          gMinUnique = true;
        } else if (currX === gMinX && currY === gMinY) {
          gMinUnique = false;
        }
        if (currX < minX) {
          minX = currX;
          iMinX = i;
        }
        if (currX > maxX) {
          maxX = currX;
          iMaxX = i;
        }
        if (currY < minY) {
          minY = currY;
          iMinY = i;
        }
        if (currY > maxY) {
          maxY = currY;
          iMaxY = i;
        }
        if (sumsBounded) {
          const sum: number = currX + currY;
          const diff: number = currX - currY;
          // Sums or differences of extreme coordinates can overflow binary64.
          if (Math.abs(sum) < Infinity && Math.abs(diff) < Infinity) {
            if (sum < minSum) {
              minSum = sum;
              iMinSum = i;
            }
            if (sum > maxSum) {
              maxSum = sum;
              iMaxSum = i;
            }
            if (diff < minDiff) {
              minDiff = diff;
              iMinDiff = i;
            }
            if (diff > maxDiff) {
              maxDiff = diff;
              iMaxDiff = i;
            }
          } else {
            sumsBounded = false;
          }
        }
      }

      if (allLeft || allRight) {
        const dx1: number = currX - prevX;
        const dy1: number = currY - prevY;
        const dx2: number = nextX - prevX;
        const dy2: number = nextY - prevY;
        const cross: number = dx1 * dy2 - dy1 * dx2;
        const margin: number =
          SIGN_MARGIN *
          (Math.abs(dx1) * Math.abs(dy2) + Math.abs(dy1) * Math.abs(dx2));
        if (allLeft) allLeft = cross > margin && cross < Infinity;
        if (allRight) allRight = cross < -margin && cross > -Infinity;
        if (allLeft || allRight) {
          const prevDir: number = dx1 > 0 || (dx1 === 0 && dy1 > 0) ? 1 : -1;
          const dxNext: number = nextX - currX;
          const dyNext: number = nextY - currY;
          const nextDir: number =
            dxNext > 0 || (dxNext === 0 && dyNext > 0) ? 1 : -1;
          if (prevDir < 0 && nextDir > 0) {
            ++lexMinCount;
            lexMinIdx = i;
          }
        }
      }

      prevX = currX;
      prevY = currY;
      currX = nextX;
      currY = nextY;
    }

    // Tier 1a: input already lexicographically sorted.
    if (isLexSorted) return walk(points);

    // Tier 1b: strictly convex simple CCW ring — rotate to its unique lex-min.
    if (allLeft && lexMinCount === 1) {
      const out: Point[] = new Array<Point>(n);
      for (let i: number = 0; i < n; ++i)
        out[i] = points[(lexMinIdx + i) % n]!;
      return out;
    }

    // Tier 1c: strictly convex simple CW ring — reverse-rotate to its unique lex-min.
    if (allRight && lexMinCount === 1) {
      const out: Point[] = new Array<Point>(n);
      for (let i: number = 0; i < n; ++i)
        out[i] = points[(lexMinIdx - i + n) % n]!;
      return out;
    }

    // Tier 2: certified star-shaped simple polygon (e.g. concave polar section) via Melkman O(N).
    if (gMinUnique) {
      const cx: number = 0.5 * minX + 0.5 * maxX;
      const cy: number = 0.5 * minY + 0.5 * maxY;
      let starDir: 1 | -1 | 0 = detectStarDirection(points, cx, cy, x0, y0);
      if (
        starDir === 0 &&
        minX < 0 &&
        maxX > 0 &&
        minY < 0 &&
        maxY > 0 &&
        (cx !== 0 || cy !== 0)
      )
        starDir = detectStarDirection(points, 0, 0, x0, y0);
      if (starDir !== 0) {
        const fast: Point[] | null = melkmanHull(points, gMinIdx, starDir);
        if (fast !== null) return fast;
      }
    }

    // Tier 3: Akl-Toussaint 8-extreme-point octagon filter before sorting survivors.
    // Span subtraction on extreme coordinates can overflow binary64.
    const spanBounded: boolean =
      sumsBounded && maxX - minX < Infinity && maxY - minY < Infinity;
    if (spanBounded) {
      const candidateIndices: readonly number[] = [
        iMinX,
        iMaxX,
        iMinY,
        iMaxY,
        iMinSum,
        iMaxSum,
        iMinDiff,
        iMaxDiff,
      ];
      const uniqueIndices: number[] = [];
      for (let i: number = 0; i < candidateIndices.length; ++i) {
        const idx: number = candidateIndices[i]!;
        if (!uniqueIndices.includes(idx)) uniqueIndices.push(idx);
      }
      const extremes: Point[] = uniqueIndices.map((idx: number): Point => points[idx]!);
      const octagon: Point[] = sortAndWalk(extremes);
      const m: number = octagon.length;
      if (m >= 3) {
        const ox: Float64Array = new Float64Array(m);
        const oy: Float64Array = new Float64Array(m);
        const edx: Float64Array = new Float64Array(m);
        const edy: Float64Array = new Float64Array(m);
        let edgesBounded: boolean = true;
        for (let j: number = 0; j < m; ++j) {
          const a: Point = octagon[j]!;
          const b: Point = octagon[j + 1 < m ? j + 1 : 0]!;
          ox[j] = a[x];
          oy[j] = a[y];
          const dx: number = b[x] - ox[j]!;
          const dy: number = b[y] - oy[j]!;
          edx[j] = dx;
          edy[j] = dy;
          // Edge deltas of extreme coordinates can overflow binary64.
          if (Math.abs(dx) < Infinity && Math.abs(dy) < Infinity) continue;
          edgesBounded = false;
          break;
        }
        if (edgesBounded) {
          const survivors: Point[] = [];
          for (let i: number = 0; i < n; ++i) {
            const p: Point = points[i]!;
            const px: number = p[x];
            const py: number = p[y];
            let strictlyInside: boolean = true;
            for (let j: number = 0; j < m; ++j) {
              const dx: number = edx[j]!;
              const dy: number = edy[j]!;
              const qx: number = px - ox[j]!;
              const qy: number = py - oy[j]!;
              const cross: number = dx * qy - dy * qx;
              const margin: number =
                SIGN_MARGIN *
                (Math.abs(dx) * Math.abs(qy) + Math.abs(dy) * Math.abs(qx));
              if (cross > margin && cross < Infinity) continue;
              strictlyInside = false;
              break;
            }
            if (!strictlyInside) survivors.push(p);
          }
          if (survivors.length >= 2) return sortAndWalk(survivors);
        }
      }
    }

    return sortAndWalk(points);
  };
}

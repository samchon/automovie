/**
 * Project a triangle or quad mesh across ascending parallel planes along one coordinate axis,
 * merging crossings into sorted disjoint intervals along both transverse axes.
 *
 * Uses the same half-open vertex classification as `AutoMovieGeometryMeshExtract.outline`
 * (a vertex lying on a cut plane counts as above it) and interpolates upward along each
 * crossing edge so adjacent faces sharing an edge meet bit-for-bit.
 *
 * @param vertices Flat XYZ vertex buffer (length `3 * vertexCount`).
 * @param faces Triangle (3-index) or quad (4-index, split on diagonal `0-2`) faces.
 * @param cuts Strictly ascending cut coordinates along `axis`.
 * @param axis Cut plane normal axis (`0` = X, `1` = Y, `2` = Z; default `2`).
 * @returns Merged disjoint intervals per cut along `(axis + 1) % 3` (`firstAxis`)
 *   and `(axis + 2) % 3` (`secondAxis`).
 */
export function projectParallelSections(
  vertices: ArrayLike<number>,
  faces: readonly (readonly number[])[],
  cuts: readonly number[],
  axis: 0 | 1 | 2 = 2,
): {
  readonly firstAxis: { readonly left: number; readonly right: number }[][];
  readonly secondAxis: { readonly left: number; readonly right: number }[][];
} {
  for (let i: number = 1; i < cuts.length; ++i) {
    if (!(cuts[i]! > cuts[i - 1]!)) {
      throw new RangeError("Expected strictly ascending section cut coordinates.");
    }
  }
  const vertexCount: number = Math.floor(vertices.length / 3);
  const bins: Uint32Array = new Uint32Array(vertexCount);
  const cutCount: number = cuts.length;

  // Bin each vertex once: first cut plane strictly above the vertex coordinate.
  for (let v: number = 0; v < vertexCount; ++v) {
    const coord: number = vertices[3 * v + axis]!;
    let lo: number = 0;
    let hi: number = cutCount;
    while (lo < hi) {
      const mid: number = (lo + hi) >>> 1;
      if (cuts[mid]! <= coord) lo = mid + 1;
      else hi = mid;
    }
    bins[v] = lo;
  }

  const axisA: 0 | 1 | 2 = ((axis + 1) % 3) as 0 | 1 | 2;
  const axisB: 0 | 1 | 2 = ((axis + 2) % 3) as 0 | 1 | 2;
  const firstAxis: IRun[][] = Array.from({ length: cutCount }, (): IRun[] => []);
  const secondAxis: IRun[][] = Array.from({ length: cutCount }, (): IRun[] => []);

  for (const face of faces) {
    if (face.length !== 3 && face.length !== 4) {
      throw new RangeError("Expected triangle or quad faces.");
    }
    for (const v of face) {
      if (v < 0 || v >= vertexCount) {
        throw new RangeError(`Vertex index ${v} out of bounds for ${vertexCount} vertices.`);
      }
    }
    projectTriangle(face[0]!, face[1]!, face[2]!);
    if (face.length === 4) projectTriangle(face[0]!, face[2]!, face[3]!);
  }

  for (let i: number = 0; i < cutCount; ++i) {
    collapseRuns(firstAxis[i]!);
    collapseRuns(secondAxis[i]!);
  }

  return { firstAxis, secondAxis };

  function projectTriangle(a: number, b: number, c: number): void {
    if (bins[a] === bins[b] && bins[b] === bins[c]) return;
    if (bins[a]! > bins[b]!) {
      const tmp: number = a;
      a = b;
      b = tmp;
    }
    if (bins[b]! > bins[c]!) {
      const tmp: number = b;
      b = c;
      c = tmp;
    }
    if (bins[a]! > bins[b]!) {
      const tmp: number = a;
      a = b;
      b = tmp;
    }
    const low: number = 3 * a;
    const midV: number = 3 * b;
    const high: number = 3 * c;
    const zLow: number = vertices[low + axis]!;
    const zHigh: number = vertices[high + axis]!;
    const binEnd: number = bins[c]!;
    const binMid: number = bins[b]!;

    for (let i: number = bins[a]!; i < binEnd; ++i) {
      const z: number = cuts[i]!;
      const from: number = i < binMid ? low : midV;
      const to: number = i < binMid ? midV : high;
      // An edge that is long in one face and short in its neighbour takes the same quotient in both.
      const t: number = (z - zLow) / (zHigh - zLow);
      const zFrom: number = vertices[from + axis]!;
      const zTo: number = vertices[to + axis]!;
      const u: number = (z - zFrom) / (zTo - zFrom);

      const xLow: number = vertices[low + axisA]!;
      const xFrom: number = vertices[from + axisA]!;
      pushRun(
        firstAxis[i]!,
        t === 1 ? vertices[high + axisA]! : xLow + t * (vertices[high + axisA]! - xLow),
        u === 1 ? vertices[to + axisA]! : xFrom + u * (vertices[to + axisA]! - xFrom),
      );

      const yLow: number = vertices[low + axisB]!;
      const yFrom: number = vertices[from + axisB]!;
      pushRun(
        secondAxis[i]!,
        t === 1 ? vertices[high + axisB]! : yLow + t * (vertices[high + axisB]! - yLow),
        u === 1 ? vertices[to + axisB]! : yFrom + u * (vertices[to + axisB]! - yFrom),
      );
    }
  }
}

interface IRun {
  left: number;
  right: number;
}

function pushRun(runs: IRun[], a: number, b: number): void {
  // Edge-plane crossing interpolation can overflow binary64 on extreme coordinates.
  if (Math.abs(a) === Infinity || Math.abs(b) === Infinity) {
    throw new RangeError("Non-finite section crossing.");
  }
  if (a === b) return;
  runs.push(a < b ? { left: a, right: b } : { left: b, right: a });
}

function collapseRuns(runs: IRun[]): void {
  if (runs.length <= 1) return;
  runs.sort((a: IRun, b: IRun): number => a.left - b.left || a.right - b.right);
  let write: number = 0;
  let cur: IRun = runs[0]!;
  for (let i: number = 1; i < runs.length; ++i) {
    const next: IRun = runs[i]!;
    if (next.left <= cur.right) {
      if (next.right > cur.right) cur.right = next.right;
    } else {
      runs[++write] = next;
      cur = next;
    }
  }
  runs.length = write + 1;
}

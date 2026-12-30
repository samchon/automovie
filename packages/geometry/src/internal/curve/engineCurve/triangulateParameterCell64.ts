import type { TriangulateParameterCell64Point } from "./TriangulateParameterCell64Point";

/**
 * Triangulate a parameter rectangle from its perimeter samples only.
 *
 * The perimeter starts at the bottom-left corner and runs counterclockwise.
 */
export function triangulateParameterCell64<T>(
  boundary: readonly T[],
  coordinates: (point: T) => readonly [number, number],
): [T, T, T][] {
  const count: number = boundary.length;
  const points: TriangulateParameterCell64Point<T>[] = new Array(count);
  let u0: number = Infinity,
    u1: number = -Infinity,
    v0: number = Infinity,
    v1: number = -Infinity;
  for (let idx: number = 0; idx < count; ++idx) {
    const value: T = boundary[idx]!;
    const uv: readonly [number, number] = coordinates(value);
    const u: number = uv[0];
    const v: number = uv[1];
    points[idx] = { value, u, v };
    if (u < u0) u0 = u;
    if (u > u1) u1 = u;
    if (v < v0) v0 = v;
    if (v > v1) v1 = v;
  }
  if (count < 4 || !(u0 < u1) || !(v0 < v1))
    throw new Error("A nonempty rectangular parameter perimeter required");

  // Partition perimeter points into bottom, top, left, right in a single pass.
  const bottom: TriangulateParameterCell64Point<T>[] = [];
  const top: TriangulateParameterCell64Point<T>[] = [];
  const leftSide: TriangulateParameterCell64Point<T>[] = [];
  const rightSide: TriangulateParameterCell64Point<T>[] = [];
  for (let idx: number = 0; idx < count; ++idx) {
    const p: TriangulateParameterCell64Point<T> = points[idx]!;
    if (p.v === v0) {
      bottom.push(p);
    } else if (p.v === v1) {
      top.push(p);
    } else if (p.u === u0) {
      leftSide.push(p);
    } else if (p.u === u1) {
      rightSide.push(p);
    } else {
      throw new Error("A nonempty rectangular parameter perimeter required");
    }
  }
  top.reverse();
  leftSide.reverse();

  if (
    bottom.length < 2 ||
    bottom[0]!.u !== u0 ||
    bottom[bottom.length - 1]!.u !== u1 ||
    top.length < 2 ||
    top[0]!.u !== u0 ||
    top[top.length - 1]!.u !== u1
  )
    throw new Error("Counterclockwise monotone rectangle sides required");
  for (let k: number = 1; k < bottom.length; ++k)
    if (bottom[k - 1]!.u > bottom[k]!.u)
      throw new Error("Counterclockwise monotone rectangle sides required");
  for (let k: number = 1; k < top.length; ++k)
    if (top[k - 1]!.u > top[k]!.u)
      throw new Error("Counterclockwise monotone rectangle sides required");
  for (let k: number = 1; k < leftSide.length; ++k)
    if (leftSide[k - 1]!.v > leftSide[k]!.v)
      throw new Error("Counterclockwise monotone rectangle sides required");
  for (let k: number = 1; k < rightSide.length; ++k)
    if (rightSide[k - 1]!.v > rightSide[k]!.v)
      throw new Error("Counterclockwise monotone rectangle sides required");

  type Tri = [
    TriangulateParameterCell64Point<T>,
    TriangulateParameterCell64Point<T>,
    TriangulateParameterCell64Point<T>,
  ];
  const triangles: Tri[] = [];
  let i: number = 0,
    j: number = 0;
  const bottomLast: number = bottom.length - 1;
  const topLast: number = top.length - 1;
  let leftTriHint: number = -1;
  let rightTriHint: number = -1;
  while (i < bottomLast || j < topLast) {
    let tri: Tri;
    if (j === topLast || (i < bottomLast && bottom[i + 1]!.u <= top[j + 1]!.u)) {
      tri = [bottom[i]!, bottom[i + 1]!, top[j]!];
      i++;
    } else {
      tri = [bottom[i]!, top[j + 1]!, top[j]!];
      j++;
    }
    const f: number = triangles.length;
    triangles.push(tri);
    if (
      leftTriHint < 0 &&
      ((tri[0].u === u0 && tri[2].u === u0 && tri[0].v !== tri[2].v && tri[1].u !== u0) ||
        (tri[0].u === u0 && tri[1].u === u0 && tri[0].v !== tri[1].v && tri[2].u !== u0) ||
        (tri[1].u === u0 && tri[2].u === u0 && tri[1].v !== tri[2].v && tri[0].u !== u0))
    )
      leftTriHint = f;
    if (
      (tri[0].u === u1 && tri[2].u === u1 && tri[0].v !== tri[2].v && tri[1].u !== u1) ||
      (tri[0].u === u1 && tri[1].u === u1 && tri[0].v !== tri[1].v && tri[2].u !== u1) ||
      (tri[1].u === u1 && tri[2].u === u1 && tri[1].v !== tri[2].v && tri[0].u !== u1)
    )
      rightTriHint = f;
  }

  for (let side: number = 0; side < 2; side++) {
    const inner: TriangulateParameterCell64Point<T>[] =
      side === 0 ? leftSide : rightSide;
    const innerLen: number = inner.length;
    if (innerLen === 0) continue;
    const u: number = side === 0 ? u0 : u1;
    const hint: number = side === 0 ? leftTriHint : rightTriHint;
    const splitTriangle = (f: number): boolean => {
      const triangle: Tri = triangles[f]!;
      for (let k: number = 0; k < 3; k++) {
        const a: TriangulateParameterCell64Point<T> = triangle[k]!,
          b: TriangulateParameterCell64Point<T> = triangle[k === 2 ? 0 : k + 1]!,
          c: TriangulateParameterCell64Point<T> = triangle[k === 0 ? 2 : k - 1]!;
        // Rounded-coincident corner samples can create a degenerate triangle on
        // this side. Split the actual rectangle edge, not that zero-area record.
        if (a.u !== u || b.u !== u || a.v === b.v || c.u === u) continue;
        if (a.v < b.v) {
          triangles[f] = [a, inner[0]!, c];
          for (let n: number = 0; n + 1 < innerLen; ++n)
            triangles.push([inner[n]!, inner[n + 1]!, c]);
          triangles.push([inner[innerLen - 1]!, b, c]);
        } else {
          triangles[f] = [a, inner[innerLen - 1]!, c];
          for (let n: number = innerLen - 1; n > 0; --n)
            triangles.push([inner[n]!, inner[n - 1]!, c]);
          triangles.push([inner[0]!, b, c]);
        }
        return true;
      }
      return false;
    };
    let found: boolean = hint >= 0 && splitTriangle(hint);
    for (let f: number = 0; !found && f < triangles.length; f++) {
      if (f === hint) continue;
      found = splitTriangle(f);
    }
    if (!found)
      throw new Error("An exterior rectangle edge could not be resolved");
  }

  const out: [T, T, T][] = new Array(triangles.length);
  for (let f: number = 0; f < triangles.length; ++f) {
    const tri: Tri = triangles[f]!;
    out[f] = [tri[0].value, tri[1].value, tri[2].value];
  }
  return out;
}

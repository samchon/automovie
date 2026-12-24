/**
 * Fit one value per vertex to a field over a surface, so that the field drawn
 * between the vertices comes closest to the true one.
 *
 * A value read at the vertex alone aliases: a feature smaller than the triangles
 * around the vertex spreads over all of them or is missed.
 *
 * Triangles that see nothing of the field, and the vertices they hold alone,
 * stay at zero and out of the system.
 *
 * @reference Kavan, Bargteil and Sloan 2011, Least Squares Vertex Baking,
 *   Computer Graphics Forum 30(4), sections 3.1 to 3.3: the system of equation
 *   9 with the edge-based term of equation 13 at the 0.1 of its measured scenes,
 *   and its clamping to the range of the field. The samples stand evenly over
 *   each triangle instead of at random. The system is solved by conjugate
 *   gradients instead of a direct factorization.
 *
 * @param positions Vertices, three numbers each, metres.
 * @param indices Corners of the triangles, one number to every place.
 * @param spacing Greatest distance between two samples of a triangle, metres.
 * @param field Reads the field, from zero to one, at barycentric weights of a triangle.
 * @returns One value per vertex, from zero to the field's greatest.
 */
export function fitHumanVertexField(
  positions: ArrayLike<number>,
  indices: ArrayLike<number>,
  spacing: number,
  field: (triangle: number, a: number, b: number, c: number) => number,
): Float64Array {
  const vertices: number = positions.length / 3;
  const load: Float64Array = new Float64Array(vertices);
  const free: Uint8Array = new Uint8Array(vertices);
  const areas: Float64Array = new Float64Array(indices.length / 3);
  const edge = (from: number, to: number): [number, number, number] => [
    positions[3 * to]! - positions[3 * from]!,
    positions[3 * to + 1]! - positions[3 * from + 1]!,
    positions[3 * to + 2]! - positions[3 * from + 2]!,
  ];
  let most: number = 0;
  for (let t: number = 0; t < areas.length; ++t) {
    const corners: readonly number[] = [
      indices[3 * t]!,
      indices[3 * t + 1]!,
      indices[3 * t + 2]!,
    ];
    const u: [number, number, number] = edge(corners[0]!, corners[1]!);
    const v: [number, number, number] = edge(corners[0]!, corners[2]!);
    const area: number = 0.5 * Math.hypot(...cross(u, v));
    areas[t] = area;
    const longest: number = Math.max(
      Math.hypot(...u),
      Math.hypot(...v),
      Math.hypot(...edge(corners[1]!, corners[2]!)),
    );
    const n: number = Math.max(1, Math.ceil(longest / spacing));
    // The samples stand inside, so the corners complete the field's range.
    most =
      Math.max(most, field(t, 1, 0, 0), field(t, 0, 1, 0), field(t, 0, 0, 1));
    let [la, lb, lc]: number[] = [0, 0, 0];
    // The centres of n x n equal triangles, standing and then hanging.
    for (let i: number = 0; i < n; ++i)
      for (let j: number = 0; i + j < n; ++j)
        for (let hang: number = 0; hang < 2; ++hang) {
          if (i + j + hang >= n) continue;
          const b: number = (i + (1 + hang) / 3) / n;
          const c: number = (j + (1 + hang) / 3) / n;
          const value: number = field(t, 1 - b - c, b, c);
          most = Math.max(most, value);
          la! += (1 - b - c) * value;
          lb! += b * value;
          lc! += c * value;
        }
    if (la! + lb! + lc! === 0) continue;
    const share: number = area / (n * n);
    [la, lb, lc].forEach((sum: number | undefined, k: number): void => {
      load[corners[k]!]! += share * sum!;
      free[corners[k]!] = 1;
    });
  }

  // Only triangles at a fitted vertex enter the system.
  const kept: number[] = [];
  const slot: Int32Array = new Int32Array(areas.length).fill(-1);
  for (let t: number = 0; t < areas.length; ++t)
    if (
      areas[t]! > 0 &&
      (free[indices[3 *
      t]!] ||
      free[indices[3 * t +
      1]!] ||
      free[indices[3 * t +
      2]!])
    ) {
      slot[t] = kept.length;
      kept.push(t);
    }
  // Gradient of each corner's hat, times the square root of the area.
  const hats: Float64Array = new Float64Array(9 * kept.length);
  const beside: Map<number, number> = new Map();
  const pairs: number[] = [];
  kept.forEach((t: number, k: number): void => {
    const corners: readonly number[] = [indices[3 * t]!, indices[3 * t + 1]!, indices[3 * t + 2]!];
    const normal: [number, number, number] = cross(edge(corners[0]!, corners[1]!), edge(corners[0]!, corners[2]!));
    const scale: number = Math.sqrt(areas[t]!) / (4 * areas[t]! * areas[t]!);
    for (let c: number = 0; c < 3; ++c) {
      const from: number = corners[(c + 1) % 3]!;
      const to: number = corners[(c + 2) % 3]!;
      const rise: [number, number, number] = cross(normal, edge(from, to));
      for (let axis: number = 0; axis < 3; ++axis)
        hats[9 * k + 3 * c + axis] = scale * rise[axis]!;
      const key: number = Math.min(from, to) * vertices + Math.max(from, to);
      const other: number | undefined = beside.get(key);
      if (other === undefined) beside.set(key, k);
      else pairs.push(other, k);
    }
  });

  const slopes: Float64Array = new Float64Array(3 * kept.length);
  const pushes: Float64Array = new Float64Array(3 * kept.length);
  /** Multiply by the matrix of the system. */
  function apply(x: Float64Array, out: Float64Array): void {
    out.fill(0);
    pushes.fill(0);
    kept.forEach((t: number, k: number): void => {
      const a: number = indices[3 * t]!;
      const b: number = indices[3 * t + 1]!;
      const c: number = indices[3 * t + 2]!;
      const mass: number = areas[t]! / 12;
      const sum: number = x[a]! + x[b]! + x[c]!;
      out[a]! += mass * (sum + x[a]!);
      out[b]! += mass * (sum + x[b]!);
      out[c]! += mass * (sum + x[c]!);
      for (let axis: number = 0; axis < 3; ++axis)
        slopes[3 * k + axis] = hats[9 * k + axis]! * x[a]! + hats[9 * k + 3 + axis]! * x[b]! +
          hats[9 * k + 6 + axis]! * x[c]!;
    });
    for (let i: number = 0; i < pairs.length; i += 2) {
      const k: number = pairs[i]!;
      const l: number = pairs[i + 1]!;
      const weight: number = SMOOTH * (areas[kept[k]!]! + areas[kept[l]!]!);
      for (let axis: number = 0; axis < 3; ++axis) {
        const push: number = weight *
          (slopes[3 * k +
          axis]! -
          slopes[3 * l +
          axis]!);
        pushes[3 * k + axis]! += push;
        pushes[3 * l + axis]! -= push;
      }
    }
    kept.forEach((t: number, k: number): void => {
      for (let c: number = 0; c < 3; ++c)
        for (let axis: number = 0; axis < 3; ++axis)
          out[indices[3 * t + c]!]! += hats[9 * k + 3 * c + axis]! * pushes[3 * k + axis]!;
    });
    for (let v: number = 0; v < vertices; ++v) if (free[v] === 0) out[v] = 0;
  }

  const x: Float64Array = new Float64Array(vertices);
  const r: Float64Array = load;
  const p: Float64Array = r.slice();
  const q: Float64Array = new Float64Array(vertices);
  let left: number = dot(r, r);
  const enough: number = PRECISION * PRECISION * left;
  for (let pass: number = 0; pass < vertices && left > enough; ++pass) {
    apply(p, q);
    const step: number = left / dot(p, q);
    for (let v: number = 0; v < vertices; ++v) {
      x[v]! += step * p[v]!;
      r[v]! -= step * q[v]!;
    }
    const next: number = dot(r, r);
    for (let v: number = 0; v < vertices; ++v)
      p[v] = r[v]! + next / left * p[v]!;
    left = next;
  }
  return x.map((value: number): number => Math.min(most, Math.max(0, value)));
}

function dot(a: Float64Array, b: Float64Array): number {
  let sum: number = 0;
  for (let i: number = 0; i < a.length; ++i) sum += a[i]! * b[i]!;
  return sum;
}

function cross(
  [ax, ay, az]: readonly [number, number, number],
  [bx, by, bz]: readonly [number, number, number],
): [number, number, number] {
  return [ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx];
}

/** Weight of the change of slope across an edge, the source's. */
const SMOOTH: number = 0.1;

/** Residual left of the load, far under one step of an eight-bit colour. */
const PRECISION: number = 1e-5;

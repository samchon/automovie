import { AutoMovieGeometrySolidVector as V } from "@automovie/geometry";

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
  return fitHumanVertexFields(
    positions,
    indices,
    spacing,
    1,
    (
      triangle: number,
      a: number,
      b: number,
      c: number,
      _active: readonly boolean[],
      out: Float64Array,
    ): void => {
      out[0] = field(triangle, a, b, c);
    },
  )[0]!;
}

/**
 * Fit one or more vertex fields on the same mesh in a single quadrature pass,
 * skipping sub-triangle sampling on triangles disjoint from each field's optional AABB
 * and solving each active system with Jacobi-preconditioned conjugate gradients.
 *
 * @param positions Vertices, three numbers each, metres.
 * @param indices Corners of the triangles, one number to every place.
 * @param spacing Greatest distance between two samples of a triangle, metres.
 * @param count Number of fields to fit simultaneously.
 * @param sample Evaluates all active fields at barycentric weights into `out`.
 * @param bounds Optional per-field world AABB `[minX, minY, minZ, maxX, maxY, maxZ]` outside which the field is 0.
 */
export function fitHumanVertexFields(
  positions: ArrayLike<number>,
  indices: ArrayLike<number>,
  spacing: number,
  count: number,
  sample: (
    triangle: number,
    a: number,
    b: number,
    c: number,
    active: readonly boolean[],
    out: Float64Array,
  ) => void,
  bounds?: readonly (readonly [number, number, number, number, number, number] | undefined)[],
): readonly Float64Array[] {
  const vertices: number = positions.length / 3;
  const triangles: number = indices.length / 3;
  const loads: Float64Array[] = Array.from({ length: count }, (): Float64Array => new Float64Array(vertices));
  const frees: Uint8Array[] = Array.from({ length: count }, (): Uint8Array => new Uint8Array(vertices));
  const mosts: Float64Array = new Float64Array(count);
  const areas: Float64Array = new Float64Array(triangles).fill(-1);
  const active: boolean[] = new Array<boolean>(count);
  const values: Float64Array = new Float64Array(count);
  const la: Float64Array = new Float64Array(count);
  const lb: Float64Array = new Float64Array(count);
  const lc: Float64Array = new Float64Array(count);
  const triArea = (t: number): number => {
    const existing: number = areas[t]!;
    if (existing >= 0) return existing;
    const i0: number = 3 * indices[3 * t]!;
    const i1: number = 3 * indices[3 * t + 1]!;
    const i2: number = 3 * indices[3 * t + 2]!;
    const ux: number = positions[i1]! - positions[i0]!;
    const uy: number = positions[i1 + 1]! - positions[i0 + 1]!;
    const uz: number = positions[i1 + 2]! - positions[i0 + 2]!;
    const vx: number = positions[i2]! - positions[i0]!;
    const vy: number = positions[i2 + 1]! - positions[i0 + 1]!;
    const vz: number = positions[i2 + 2]! - positions[i0 + 2]!;
    const cx: number = uy * vz - uz * vy;
    const cy: number = uz * vx - ux * vz;
    const cz: number = ux * vy - uy * vx;
    const a: number = 0.5 * Math.sqrt(cx * cx + cy * cy + cz * cz);
    areas[t] = a;
    return a;
  };

  for (let t: number = 0; t < triangles; ++t) {
    const c0: number = indices[3 * t]!;
    const c1: number = indices[3 * t + 1]!;
    const c2: number = indices[3 * t + 2]!;
    const i0: number = 3 * c0;
    const i1: number = 3 * c1;
    const i2: number = 3 * c2;
    let anyActive: boolean = false;
    if (bounds === undefined) {
      for (let f: number = 0; f < count; ++f) active[f] = true;
      anyActive = count > 0;
    } else {
      const ax: number = positions[i0]!;
      const ay: number = positions[i0 + 1]!;
      const az: number = positions[i0 + 2]!;
      const bx: number = positions[i1]!;
      const by: number = positions[i1 + 1]!;
      const bz: number = positions[i1 + 2]!;
      const cx: number = positions[i2]!;
      const cy: number = positions[i2 + 1]!;
      const cz: number = positions[i2 + 2]!;
      const minX: number = Math.min(ax, bx, cx);
      const maxX: number = Math.max(ax, bx, cx);
      const minY: number = Math.min(ay, by, cy);
      const maxY: number = Math.max(ay, by, cy);
      const minZ: number = Math.min(az, bz, cz);
      const maxZ: number = Math.max(az, bz, cz);
      for (let f: number = 0; f < count; ++f) {
        const box: readonly [number, number, number, number, number, number] | undefined = bounds[f];
        const hit: boolean = box === undefined || (
          maxX >= box[0] && minX <= box[3] &&
          maxY >= box[1] && minY <= box[4] &&
          maxZ >= box[2] && minZ <= box[5]
        );
        active[f] = hit;
        if (hit) anyActive = true;
      }
    }
    if (!anyActive) continue;

    const ux: number = positions[i1]! - positions[i0]!;
    const uy: number = positions[i1 + 1]! - positions[i0 + 1]!;
    const uz: number = positions[i1 + 2]! - positions[i0 + 2]!;
    const vx: number = positions[i2]! - positions[i0]!;
    const vy: number = positions[i2 + 1]! - positions[i0 + 1]!;
    const vz: number = positions[i2 + 2]! - positions[i0 + 2]!;
    const wx: number = positions[i2]! - positions[i1]!;
    const wy: number = positions[i2 + 1]! - positions[i1 + 1]!;
    const wz: number = positions[i2 + 2]! - positions[i1 + 2]!;
    const nx: number = uy * vz - uz * vy;
    const ny: number = uz * vx - ux * vz;
    const nz: number = ux * vy - uy * vx;
    const area: number = 0.5 * Math.sqrt(nx * nx + ny * ny + nz * nz);
    areas[t] = area;
    const longest: number = Math.max(
      Math.sqrt(ux * ux + uy * uy + uz * uz),
      Math.sqrt(vx * vx + vy * vy + vz * vz),
      Math.sqrt(wx * wx + wy * wy + wz * wz),
    );
    const n: number = Math.max(1, Math.ceil(longest / spacing));
    // The samples stand inside, so the corners complete each field's range.
    sample(t, 1, 0, 0, active, values);
    for (let f: number = 0; f < count; ++f)
      if (active[f] && values[f]! > mosts[f]!) mosts[f] = values[f]!;
    sample(t, 0, 1, 0, active, values);
    for (let f: number = 0; f < count; ++f)
      if (active[f] && values[f]! > mosts[f]!) mosts[f] = values[f]!;
    sample(t, 0, 0, 1, active, values);
    for (let f: number = 0; f < count; ++f)
      if (active[f] && values[f]! > mosts[f]!) mosts[f] = values[f]!;

    la.fill(0);
    lb.fill(0);
    lc.fill(0);
    // The centres of n x n equal triangles, standing and then hanging.
    for (let i: number = 0; i < n; ++i)
      for (let j: number = 0; i + j < n; ++j)
        for (let hang: number = 0; hang < 2; ++hang) {
          if (i + j + hang >= n) continue;
          const b: number = (i + (1 + hang) / 3) / n;
          const c: number = (j + (1 + hang) / 3) / n;
          const a: number = 1 - b - c;
          sample(t, a, b, c, active, values);
          for (let f: number = 0; f < count; ++f) {
            if (!active[f]) continue;
            const value: number = values[f]!;
            if (value > mosts[f]!) mosts[f] = value;
            la[f]! += a * value;
            lb[f]! += b * value;
            lc[f]! += c * value;
          }
        }
    const share: number = area / (n * n);
    for (let f: number = 0; f < count; ++f) {
      if (!active[f]) continue;
      if (la[f]! + lb[f]! + lc[f]! === 0) continue;
      const load: Float64Array = loads[f]!;
      const free: Uint8Array = frees[f]!;
      load[c0]! += share * la[f]!;
      load[c1]! += share * lb[f]!;
      load[c2]! += share * lc[f]!;
      free[c0] = 1;
      free[c1] = 1;
      free[c2] = 1;
    }
  }

  return Array.from({ length: count }, (_: unknown, f: number): Float64Array =>
    solveField(positions, indices, vertices, triangles, triArea, loads[f]!, frees[f]!, mosts[f]!),
  );
}

function solveField(
  positions: ArrayLike<number>,
  indices: ArrayLike<number>,
  vertices: number,
  triangles: number,
  triArea: (t: number) => number,
  load: Float64Array,
  free: Uint8Array,
  most: number,
): Float64Array {
  let left: number = dot(load, load);
  if (left === 0) return new Float64Array(vertices);

  // Only triangles at a fitted vertex enter the system.
  const kept: number[] = [];
  for (let t: number = 0; t < triangles; ++t)
    if (
      (free[indices[3 * t]!] || free[indices[3 * t + 1]!] || free[indices[3 * t + 2]!]) &&
      triArea(t) > 0
    )
      kept.push(t);

  const keptCount: number = kept.length;
  const keptA: Uint32Array = new Uint32Array(keptCount);
  const keptB: Uint32Array = new Uint32Array(keptCount);
  const keptC: Uint32Array = new Uint32Array(keptCount);
  const keptArea: Float64Array = new Float64Array(keptCount);
  const hats: Float64Array = new Float64Array(9 * keptCount);
  const diag: Float64Array = new Float64Array(vertices);
  const beside: Map<number, number> = new Map();
  const pairs: number[] = [];
  const edge = (from: number, to: number): [number, number, number] => [
    positions[3 * to]! - positions[3 * from]!,
    positions[3 * to + 1]! - positions[3 * from + 1]!,
    positions[3 * to + 2]! - positions[3 * from + 2]!,
  ];

  for (let k: number = 0; k < keptCount; ++k) {
    const t: number = kept[k]!;
    const a: number = indices[3 * t]!;
    const b: number = indices[3 * t + 1]!;
    const c: number = indices[3 * t + 2]!;
    const area: number = triArea(t);
    keptA[k] = a;
    keptB[k] = b;
    keptC[k] = c;
    keptArea[k] = area;
    const massDiag: number = area / 6;
    diag[a]! += massDiag;
    diag[b]! += massDiag;
    diag[c]! += massDiag;
    const corners: readonly [number, number, number] = [a, b, c];
    const normal: [number, number, number] = V.cross(edge(a, b), edge(a, c));
    const scale: number = Math.sqrt(area) / (4 * area * area);
    for (let corner: number = 0; corner < 3; ++corner) {
      const from: number = corners[(corner + 1) % 3]!;
      const to: number = corners[(corner + 2) % 3]!;
      const rise: [number, number, number] = V.cross(normal, edge(from, to));
      const base: number = 9 * k + 3 * corner;
      hats[base] = scale * rise[0];
      hats[base + 1] = scale * rise[1];
      hats[base + 2] = scale * rise[2];
      const key: number = Math.min(from, to) * vertices + Math.max(from, to);
      const other: number | undefined = beside.get(key);
      if (other === undefined) beside.set(key, k);
      else pairs.push(other, k);
    }
  }

  // Add exact diagonal smoothness terms for Jacobi preconditioning.
  for (let i: number = 0; i < pairs.length; i += 2) {
    const k: number = pairs[i]!;
    const l: number = pairs[i + 1]!;
    const weight: number = SMOOTH * (keptArea[k]! + keptArea[l]!);
    const ka: number = keptA[k]!;
    const kb: number = keptB[k]!;
    const kc: number = keptC[k]!;
    const la: number = keptA[l]!;
    const lb: number = keptB[l]!;
    const lc: number = keptC[l]!;
    const kCorners: readonly [number, number, number] = [ka, kb, kc];
    const lCorners: readonly [number, number, number] = [la, lb, lc];
    for (let ci: number = 0; ci < 3; ++ci) {
      const v: number = kCorners[ci]!;
      const kbBase: number = 9 * k + 3 * ci;
      const hx: number = hats[kbBase]!;
      const hy: number = hats[kbBase + 1]!;
      const hz: number = hats[kbBase + 2]!;
      const match: number = v === la ? 0 : v === lb ? 1 : v === lc ? 2 : -1;
      if (match >= 0) {
        const lbBase: number = 9 * l + 3 * match;
        const gx: number = hx - hats[lbBase]!;
        const gy: number = hy - hats[lbBase + 1]!;
        const gz: number = hz - hats[lbBase + 2]!;
        diag[v]! += weight * (gx * gx + gy * gy + gz * gz);
      } else {
        diag[v]! += weight * (hx * hx + hy * hy + hz * hz);
      }
    }
    for (let cj: number = 0; cj < 3; ++cj) {
      const v: number = lCorners[cj]!;
      if (v === ka || v === kb || v === kc) continue;
      const lbBase: number = 9 * l + 3 * cj;
      const hx: number = hats[lbBase]!;
      const hy: number = hats[lbBase + 1]!;
      const hz: number = hats[lbBase + 2]!;
      diag[v]! += weight * (hx * hx + hy * hy + hz * hz);
    }
  }

  const invDiag: Float64Array = new Float64Array(vertices);
  for (let v: number = 0; v < vertices; ++v)
    if (free[v] !== 0 && diag[v]! > 0) invDiag[v] = 1 / diag[v]!;

  const slopes: Float64Array = new Float64Array(3 * keptCount);
  const pushes: Float64Array = new Float64Array(3 * keptCount);
  /** Multiply by the matrix of the system. */
  function apply(x: Float64Array, out: Float64Array): void {
    out.fill(0);
    pushes.fill(0);
    for (let k: number = 0; k < keptCount; ++k) {
      const a: number = keptA[k]!;
      const b: number = keptB[k]!;
      const c: number = keptC[k]!;
      const xa: number = x[a]!;
      const xb: number = x[b]!;
      const xc: number = x[c]!;
      const mass: number = keptArea[k]! / 12;
      const sum: number = xa + xb + xc;
      out[a]! += mass * (sum + xa);
      out[b]! += mass * (sum + xb);
      out[c]! += mass * (sum + xc);
      const hb: number = 9 * k;
      const sb: number = 3 * k;
      slopes[sb] = hats[hb]! * xa + hats[hb + 3]! * xb + hats[hb + 6]! * xc;
      slopes[sb + 1] = hats[hb + 1]! * xa + hats[hb + 4]! * xb + hats[hb + 7]! * xc;
      slopes[sb + 2] = hats[hb + 2]! * xa + hats[hb + 5]! * xb + hats[hb + 8]! * xc;
    }
    for (let i: number = 0; i < pairs.length; i += 2) {
      const k: number = pairs[i]!;
      const l: number = pairs[i + 1]!;
      const weight: number = SMOOTH * (keptArea[k]! + keptArea[l]!);
      const sk: number = 3 * k;
      const sl: number = 3 * l;
      const p0: number = weight * (slopes[sk]! - slopes[sl]!);
      const p1: number = weight * (slopes[sk + 1]! - slopes[sl + 1]!);
      const p2: number = weight * (slopes[sk + 2]! - slopes[sl + 2]!);
      pushes[sk]! += p0;
      pushes[sk + 1]! += p1;
      pushes[sk + 2]! += p2;
      pushes[sl]! -= p0;
      pushes[sl + 1]! -= p1;
      pushes[sl + 2]! -= p2;
    }
    for (let k: number = 0; k < keptCount; ++k) {
      const a: number = keptA[k]!;
      const b: number = keptB[k]!;
      const c: number = keptC[k]!;
      const hb: number = 9 * k;
      const pb: number = 3 * k;
      const p0: number = pushes[pb]!;
      const p1: number = pushes[pb + 1]!;
      const p2: number = pushes[pb + 2]!;
      out[a]! += hats[hb]! * p0 + hats[hb + 1]! * p1 + hats[hb + 2]! * p2;
      out[b]! += hats[hb + 3]! * p0 + hats[hb + 4]! * p1 + hats[hb + 5]! * p2;
      out[c]! += hats[hb + 6]! * p0 + hats[hb + 7]! * p1 + hats[hb + 8]! * p2;
    }
    for (let v: number = 0; v < vertices; ++v) if (free[v] === 0) out[v] = 0;
  }

  const x: Float64Array = new Float64Array(vertices);
  const r: Float64Array = load;
  const z: Float64Array = new Float64Array(vertices);
  let rz: number = 0;
  for (let v: number = 0; v < vertices; ++v) {
    const zv: number = invDiag[v]! * r[v]!;
    z[v] = zv;
    rz += r[v]! * zv;
  }
  const p: Float64Array = z.slice();
  const q: Float64Array = new Float64Array(vertices);
  const enough: number = PRECISION * PRECISION * left;
  for (let pass: number = 0; pass < vertices && left > enough; ++pass) {
    apply(p, q);
    const pq: number = dot(p, q);
    if (pq <= 0) break;
    const step: number = rz / pq;
    for (let v: number = 0; v < vertices; ++v) {
      x[v]! += step * p[v]!;
      r[v]! -= step * q[v]!;
    }
    left = dot(r, r);
    if (left <= enough) break;
    let nextRz: number = 0;
    for (let v: number = 0; v < vertices; ++v) {
      const zv: number = invDiag[v]! * r[v]!;
      z[v] = zv;
      nextRz += r[v]! * zv;
    }
    const beta: number = nextRz / rz;
    for (let v: number = 0; v < vertices; ++v)
      p[v] = z[v]! + beta * p[v]!;
    rz = nextRz;
  }
  return x.map((value: number): number => Math.min(most, Math.max(0, value)));
}

function dot(a: Float64Array, b: Float64Array): number {
  let sum: number = 0;
  for (let i: number = 0; i < a.length; ++i) sum += a[i]! * b[i]!;
  return sum;
}

/** Weight of the change of slope across an edge, the source's. */
const SMOOTH: number = 0.1;

/** Residual left of the load, far under one step of an eight-bit colour. */
const PRECISION: number = 1e-5;

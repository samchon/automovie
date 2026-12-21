import type { IHumanBodyWeightBinding } from "./IHumanBodyWeightBinding";

/**
 * Diffuse a scalar carrier fraction over the physical one-ring of mixed
 * rows. Fixed neighbours supply their fraction or -1 when unrelated.
 * An isolated row retains its original fraction.
 */
export function relaxHumanCarrierShares(
  { positions, indices, coincident }: IHumanBodyWeightBinding,
  rowOf: Int32Array,
  boundary: Float64Array,
  values: Float64Array,
): Float64Array {
  // Mean value coordinates reproduce a linear weight ramp on a planar
  // patch even when the two sides have different triangle densities.
  // Each corner contributes tan(angle / 2) to its two outgoing edges.
  // See libigl fef4d6da6a19, include/igl/mvc.cpp:145-150.
  const edges: number[] = [];
  const coefficients: number[] = [];
  const degree = new Float64Array(values.length);
  const fixed = new Float64Array(values.length);
  function connect(i: number, b: number, weight: number): void {
    const j = rowOf[b]!;
    if (boundary[b]! < 0 || i === j) return;
    degree[i] = degree[i]! + weight;
    if (j < 0) fixed[i] = fixed[i]! + weight * boundary[b]!;
    else {
      edges.push(i, j);
      coefficients.push(weight);
    }
  }
  function corner(a: number, b: number, c: number): void {
    const i = rowOf[a]!;
    if (i < 0) return;
    const ux = positions[3 * b]! - positions[3 * a]!;
    const uy = positions[3 * b + 1]! - positions[3 * a + 1]!;
    const uz = positions[3 * b + 2]! - positions[3 * a + 2]!;
    const vx = positions[3 * c]! - positions[3 * a]!;
    const vy = positions[3 * c + 1]! - positions[3 * a + 1]!;
    const vz = positions[3 * c + 2]! - positions[3 * a + 2]!;
    const u = Math.hypot(ux, uy, uz), v = Math.hypot(vx, vy, vz);
    const area = Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx);
    if (!area) return;
    const dot = ux * vx + uy * vy + uz * vz;
    // Use the conjugate form at obtuse angles to avoid cancellation.
    const tangent = dot < 0 ? (u * v - dot) / area : area / (u * v + dot);
    connect(i, b, tangent / u);
    connect(i, c, tangent / v);
  }
  let identityCoincident: boolean = true;
  for (let v: number = 0; v < coincident.length; ++v) {
    if (coincident[v] !== v) {
      identityCoincident = false;
      break;
    }
  }
  const idxLen: number = indices.length;
  if (identityCoincident) {
    for (let h = 0; h < idxLen; h += 3) {
      const a = indices[h]!, b = indices[h + 1]!, c = indices[h + 2]!;
      if (rowOf[a]! < 0 && rowOf[b]! < 0 && rowOf[c]! < 0) continue;
      corner(a, b, c);
      corner(b, c, a);
      corner(c, a, b);
    }
  } else {
    for (let h = 0; h < idxLen; h += 3) {
      const a = coincident[indices[h]!]!, b = coincident[indices[h + 1]!]!, c = coincident[indices[h + 2]!]!;
      if (rowOf[a]! < 0 && rowOf[b]! < 0 && rowOf[c]! < 0) continue;
      corner(a, b, c);
      corner(b, c, a);
      corner(c, a, b);
    }
  }
  const edgeCount: number = coefficients.length;
  const edgeDst: Int32Array = new Int32Array(edgeCount);
  const edgeSrc: Int32Array = new Int32Array(edgeCount);
  const edgeWeight: Float64Array = new Float64Array(edgeCount);
  for (let k = 0; k < edgeCount; ++k) {
    edgeDst[k] = edges[2 * k]!;
    edgeSrc[k] = edges[2 * k + 1]!;
    edgeWeight[k] = coefficients[k]!;
  }
  const sum = new Float64Array(values.length);
  for (let pass = 0; pass < 64; ++pass) {
    sum.set(fixed);
    for (let k = 0; k < edgeCount; ++k) {
      const i = edgeDst[k]!;
      sum[i] = sum[i]! + edgeWeight[k]! * values[edgeSrc[k]!]!;
    }
    for (let i = 0; i < values.length; ++i)
      if (degree[i]! > 0) values[i] = (values[i]! + sum[i]! / degree[i]!) / 2;
  }
  return degree;
}

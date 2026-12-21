import type { IHumanBodyWeightBinding } from "./IHumanBodyWeightBinding";

/**
 * Spread the deltoid's turn through the existing arm and trunk overlap.
 * Only transferred mixed rows move. The axial twist distribution, shoulder
 * to chest ratio and every unrelated influence stay as the donor supplied.
 * Seam copies use their representative's neighbourhood on both charts.
 */
export function relaxHumanArmWeights(
  binding: IHumanBodyWeightBinding,
  slots: ArrayLike<number>,
  weights: number[],
): void {
  const { palette, rows, coincident, positions, indices } = binding;
  const arm = palette.map((name) =>
    name.startsWith("rightUpperArm") ? 1 : name.startsWith("leftUpperArm") ? -1 : 0);
  if (!arm.some(Boolean)) return;
  const shoulder = palette.map((name) =>
    name === "rightShoulder" ? 1 : name === "leftShoulder" ? -1 : 0);
  const trunk = palette.map((name) => name === "chest" || name === "upperChest" || name === "spine");
  const count = coincident.length;
  if (!count) return;
  const stride = weights.length / count;
  const rowOf = new Int32Array(count).fill(-1);
  const boundary = new Float64Array(count);
  const vertices: number[] = [];
  const sides: number[] = [];
  const carriers: number[] = [];
  for (let v = 0; v < count; ++v) {
    if (coincident[v] !== v) continue;
    const first = stride * v, last = first + stride;
    let left = 0, right = 0, chest = 0, leftShoulder = 0, rightShoulder = 0;
    for (let k = first; k < last; ++k) {
      const slot = slots[k]!;
      const w = weights[k]!;
      if (arm[slot] === 1) right += w;
      else if (arm[slot] === -1) left += w;
      else if (trunk[slot]) chest += w;
      else if (shoulder[slot] === 1) rightShoulder += w;
      else if (shoulder[slot] === -1) leftShoulder += w;
    }
    const side = positions[v * 3 + 2]! > 0 ? 1 : -1;
    const own = side === 1 ? right : left;
    const carrier = chest + (side === 1 ? rightShoulder : leftShoulder);
    if (rows.starts[v]! < 0 || own <= 0 || carrier <= 0) {
      // Fixed neighbours constrain the same conditional share as mobile
      // rows. A wholly unrelated row supplies no arm or trunk boundary.
      boundary[v] = own + carrier > 0 ? own / (own + carrier) : -1;
      continue;
    }
    boundary[v] = own;
    rowOf[v] = vertices.length;
    vertices.push(v);
    sides.push(side);
    carriers.push(carrier);
  }
  if (!vertices.length) return;

  // Mean value coordinates reproduce a linear weight ramp on a planar
  // patch even when the two sides have different triangle densities.
  // Each corner contributes tan(angle / 2) to its two outgoing edges.
  // See libigl fef4d6da6a19, include/igl/mvc.cpp:145-150.
  const edges: number[] = [];
  const coefficients: number[] = [];
  const degree = new Float64Array(vertices.length);
  const fixed = new Float64Array(vertices.length);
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
  for (let h = 0; h < indices.length; h += 3) {
    const a = coincident[indices[h]!]!, b = coincident[indices[h + 1]!]!, c = coincident[indices[h + 2]!]!;
    if (rowOf[a]! < 0 && rowOf[b]! < 0 && rowOf[c]! < 0) continue;
    corner(a, b, c);
    corner(b, c, a);
    corner(c, a, b);
  }
  // A symmetric cubic keeps both endpoints and a balanced row fixed.
  // For t + k t(1-t)(1-2t), the central slope is 1-k/2. Choosing
  // k = 1.5 leaves a quarter of the donor gradient at equal influence.
  // The half-step averages the current and adjacent shares each sweep.
  // Calibration on 1,312 mixed SOMA-X triangles (01ab5b5c0876), rotating
  // the arm about the fixed shoulder to 135 degrees without correctives:
  // after 4/16/64/128 sweeps, 12/18/0/0 faces retained less than 33%
  // of their rest area. The first tested count clearing that threshold
  // was 64 (minimum ratio 0.342). This is a donor-only measurement.
  const values = Float64Array.from(vertices, (v, i) => {
    const own = boundary[v]!;
    const t = own / (own + carriers[i]!);
    return t + 1.5 * t * (1 - t) * (1 - 2 * t);
  });
  const sum = new Float64Array(vertices.length);
  for (let pass = 0; pass < 64; ++pass) {
    sum.set(fixed);
    for (let k = 0; k < coefficients.length; ++k) {
      const i = edges[2 * k]!, j = edges[2 * k + 1]!, w = coefficients[k]!;
      sum[i] = sum[i]! + w * values[j]!;
    }
    for (let i = 0; i < values.length; ++i)
      if (degree[i]! > 0) values[i] = (values[i]! + sum[i]! / degree[i]!) / 2;
  }
  for (let i = 0; i < vertices.length; ++i) {
    const v = vertices[i]!, side = sides[i]!;
    if (!degree[i]) continue;
    // Subtracting a near-unit arm fraction from one loses precision in
    // a small carrier. Preserve each group's original mass explicitly.
    const own = boundary[v]!, carrier = carriers[i]!;
    const total = own + carrier;
    const next = Math.max(0, Math.min(1, values[i]!));
    const start = stride * v, end = start + stride;
    for (let k = start; k < end; ++k) {
      const slot = slots[k]!;
      if (arm[slot] === side) weights[k] = (weights[k]! / own) * (total * next);
      else if (trunk[slot] || shoulder[slot] === side)
        weights[k] = (weights[k]! / carrier) * (total * (1 - next));
    }
  }
  // Packing has already scattered seam aliases. Copy the new influences
  // in their identical slot order before the independent facial passes.
  for (let v = 0; v < count; ++v) {
    const first = coincident[v]!;
    if (first !== v && rowOf[first]! >= 0)
      for (let k = 0; k < stride; ++k) weights[v * stride + k] = weights[first * stride + k]!;
  }
}

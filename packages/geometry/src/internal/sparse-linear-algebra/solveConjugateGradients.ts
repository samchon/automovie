import type { IConjugateGradientSystem } from "./IConjugateGradientSystem";

/**
 * Solve a symmetric positive system by conjugate gradients with its diagonal as
 * the preconditioner (Hestenes and Stiefel 1952).
 *
 * The channels share the products with the matrix and nothing else: each stops
 * by its own residual, and its answer is the one it would have alone. A channel
 * without a load answers zero, and one whose direction has no positive energy
 * keeps the answer it has.
 *
 * @returns The answers, `channels` numbers per row.
 */
export function solveConjugateGradients(
  system: IConjugateGradientSystem,
): Float64Array {
  const { diagonal, apply, csr, load, channels, tolerance, limit }: IConjugateGradientSystem = system;
  const rows: number = diagonal.length;
  if (csr !== undefined) {
    if (channels === 4)
      return solveCsr4(diagonal, csr.start, csr.neighbour, csr.coupling, load, tolerance, limit);
    if (channels === 3)
      return solveCsr3(diagonal, csr.start, csr.neighbour, csr.coupling, load, tolerance, limit);
    if (channels === 1)
      return solveCsr1(diagonal, csr.start, csr.neighbour, csr.coupling, load, tolerance, limit);
    return solveCsrGeneric(
      diagonal,
      csr.start,
      csr.neighbour,
      csr.coupling,
      load,
      channels,
      tolerance,
      limit,
    );
  }
  const total: number = rows * channels;
  const answer: Float64Array = new Float64Array(total);
  const residual: Float64Array = Float64Array.from(load);
  const direction: Float64Array = new Float64Array(total);
  const preconditioned: Float64Array = new Float64Array(total);
  const product: Float64Array = new Float64Array(total);
  const left: Float64Array = new Float64Array(channels);
  const power: Float64Array = new Float64Array(channels);
  const next: Float64Array = new Float64Array(channels);
  const energy: Float64Array = new Float64Array(channels);
  const step: Float64Array = new Float64Array(channels);
  for (let i: number = 0, k: number = 0; i < rows; ++i) {
    const d: number = diagonal[i]!;
    for (let c: number = 0; c < channels; ++c, ++k) {
      const r: number = residual[k]!;
      const z: number = r / d;
      direction[k] = z;
      left[c] = left[c]! + r * r;
      power[c] = power[c]! + r * z;
    }
  }
  const goal: Float64Array = left.map(
    (value: number): number => tolerance * value,
  );

  for (let pass: number = 0; pass < limit; ++pass) {
    let active: boolean = false;
    for (let c: number = 0; c < channels; ++c) {
      if (left[c]! > goal[c]!) {
        active = true;
        break;
      }
    }
    if (!active) break;
    apply(direction, product);
    energy.fill(0);
    for (let i: number = 0, k: number = 0; i < rows; ++i)
      for (let c: number = 0; c < channels; ++c, ++k)
        energy[c] = energy[c]! + direction[k]! * product[k]!;
    for (let c: number = 0; c < channels; ++c) {
      if (!(energy[c]! > 0)) goal[c] = Infinity;
      step[c] = left[c]! > goal[c]! ? power[c]! / energy[c]! : 0;
    }
    left.fill(0);
    next.fill(0);
    for (let i: number = 0, k: number = 0; i < rows; ++i) {
      const d: number = diagonal[i]!;
      for (let c: number = 0; c < channels; ++c, ++k) {
        const s: number = step[c]!;
        answer[k] = answer[k]! + s * direction[k]!;
        const r: number = residual[k]! - s * product[k]!;
        const z: number = r / d;
        residual[k] = r;
        preconditioned[k] = z;
        left[c] = left[c]! + r * r;
        next[c] = next[c]! + r * z;
      }
    }
    for (let c: number = 0; c < channels; ++c) {
      step[c] = power[c]! > 0 ? next[c]! / power[c]! : 0;
      power[c] = next[c]!;
    }
    if (pass + 1 === limit) break;
    let more: boolean = false;
    for (let c: number = 0; c < channels; ++c) {
      if (left[c]! > goal[c]!) {
        more = true;
        break;
      }
    }
    if (!more) break;
    for (let i: number = 0, k: number = 0; i < rows; ++i)
      for (let c: number = 0; c < channels; ++c, ++k)
        direction[k] = preconditioned[k]! + step[c]! * direction[k]!;
  }
  return answer;
}

function solveCsr4(
  diagonal: Float64Array,
  start: Int32Array,
  neighbour: Int32Array,
  coupling: Float64Array,
  load: Float64Array,
  tolerance: number,
  limit: number,
): Float64Array {
  const rows: number = diagonal.length;
  const total: number = rows << 2;
  const answer: Float64Array = new Float64Array(total);
  const residual: Float64Array = Float64Array.from(load);
  const direction: Float64Array = new Float64Array(total);
  const preconditioned: Float64Array = new Float64Array(total);
  const product: Float64Array = new Float64Array(total);
  let l0: number = 0;
  let l1: number = 0;
  let l2: number = 0;
  let l3: number = 0;
  let pw0: number = 0;
  let pw1: number = 0;
  let pw2: number = 0;
  let pw3: number = 0;
  for (let i: number = 0; i < rows; ++i) {
    const at: number = i << 2;
    const d: number = diagonal[i]!;
    const r0: number = residual[at]!;
    const r1: number = residual[at + 1]!;
    const r2: number = residual[at + 2]!;
    const r3: number = residual[at + 3]!;
    const z0: number = r0 / d;
    const z1: number = r1 / d;
    const z2: number = r2 / d;
    const z3: number = r3 / d;
    direction[at] = z0;
    direction[at + 1] = z1;
    direction[at + 2] = z2;
    direction[at + 3] = z3;
    l0 = l0 + r0 * r0;
    l1 = l1 + r1 * r1;
    l2 = l2 + r2 * r2;
    l3 = l3 + r3 * r3;
    pw0 = pw0 + r0 * z0;
    pw1 = pw1 + r1 * z1;
    pw2 = pw2 + r2 * z2;
    pw3 = pw3 + r3 * z3;
  }
  let g0: number = tolerance * l0;
  let g1: number = tolerance * l1;
  let g2: number = tolerance * l2;
  let g3: number = tolerance * l3;

  for (let pass: number = 0; pass < limit; ++pass) {
    if (!(l0 > g0) && !(l1 > g1) && !(l2 > g2) && !(l3 > g3)) break;
    let e0: number = 0;
    let e1: number = 0;
    let e2: number = 0;
    let e3: number = 0;
    for (let i: number = 0; i < rows; ++i) {
      const at: number = i << 2;
      const d: number = diagonal[i]!;
      const x0: number = direction[at]!;
      const x1: number = direction[at + 1]!;
      const x2: number = direction[at + 2]!;
      const x3: number = direction[at + 3]!;
      let p0: number = d * x0;
      let p1: number = d * x1;
      let p2: number = d * x2;
      let p3: number = d * x3;
      const end: number = start[i + 1]!;
      for (let e: number = start[i]!; e < end; ++e) {
        const other: number = neighbour[e]! << 2;
        const w: number = coupling[e]!;
        p0 = p0 - w * direction[other]!;
        p1 = p1 - w * direction[other + 1]!;
        p2 = p2 - w * direction[other + 2]!;
        p3 = p3 - w * direction[other + 3]!;
      }
      product[at] = p0;
      product[at + 1] = p1;
      product[at + 2] = p2;
      product[at + 3] = p3;
      e0 = e0 + x0 * p0;
      e1 = e1 + x1 * p1;
      e2 = e2 + x2 * p2;
      e3 = e3 + x3 * p3;
    }
    if (!(e0 > 0)) g0 = Infinity;
    if (!(e1 > 0)) g1 = Infinity;
    if (!(e2 > 0)) g2 = Infinity;
    if (!(e3 > 0)) g3 = Infinity;
    const s0: number = l0 > g0 ? pw0 / e0 : 0;
    const s1: number = l1 > g1 ? pw1 / e1 : 0;
    const s2: number = l2 > g2 ? pw2 / e2 : 0;
    const s3: number = l3 > g3 ? pw3 / e3 : 0;
    l0 = 0;
    l1 = 0;
    l2 = 0;
    l3 = 0;
    let n0: number = 0;
    let n1: number = 0;
    let n2: number = 0;
    let n3: number = 0;
    for (let i: number = 0; i < rows; ++i) {
      const at: number = i << 2;
      const d: number = diagonal[i]!;
      answer[at] = answer[at]! + s0 * direction[at]!;
      const r0: number = residual[at]! - s0 * product[at]!;
      const z0: number = r0 / d;
      residual[at] = r0;
      preconditioned[at] = z0;
      l0 = l0 + r0 * r0;
      n0 = n0 + r0 * z0;

      answer[at + 1] = answer[at + 1]! + s1 * direction[at + 1]!;
      const r1: number = residual[at + 1]! - s1 * product[at + 1]!;
      const z1: number = r1 / d;
      residual[at + 1] = r1;
      preconditioned[at + 1] = z1;
      l1 = l1 + r1 * r1;
      n1 = n1 + r1 * z1;

      answer[at + 2] = answer[at + 2]! + s2 * direction[at + 2]!;
      const r2: number = residual[at + 2]! - s2 * product[at + 2]!;
      const z2: number = r2 / d;
      residual[at + 2] = r2;
      preconditioned[at + 2] = z2;
      l2 = l2 + r2 * r2;
      n2 = n2 + r2 * z2;

      answer[at + 3] = answer[at + 3]! + s3 * direction[at + 3]!;
      const r3: number = residual[at + 3]! - s3 * product[at + 3]!;
      const z3: number = r3 / d;
      residual[at + 3] = r3;
      preconditioned[at + 3] = z3;
      l3 = l3 + r3 * r3;
      n3 = n3 + r3 * z3;
    }
    const b0: number = pw0 > 0 ? n0 / pw0 : 0;
    const b1: number = pw1 > 0 ? n1 / pw1 : 0;
    const b2: number = pw2 > 0 ? n2 / pw2 : 0;
    const b3: number = pw3 > 0 ? n3 / pw3 : 0;
    pw0 = n0;
    pw1 = n1;
    pw2 = n2;
    pw3 = n3;
    if (pass + 1 === limit) break;
    if (!(l0 > g0) && !(l1 > g1) && !(l2 > g2) && !(l3 > g3)) break;
    for (let i: number = 0; i < rows; ++i) {
      const at: number = i << 2;
      direction[at] = preconditioned[at]! + b0 * direction[at]!;
      direction[at + 1] = preconditioned[at + 1]! + b1 * direction[at + 1]!;
      direction[at + 2] = preconditioned[at + 2]! + b2 * direction[at + 2]!;
      direction[at + 3] = preconditioned[at + 3]! + b3 * direction[at + 3]!;
    }
  }
  return answer;
}

function solveCsr3(
  diagonal: Float64Array,
  start: Int32Array,
  neighbour: Int32Array,
  coupling: Float64Array,
  load: Float64Array,
  tolerance: number,
  limit: number,
): Float64Array {
  const rows: number = diagonal.length;
  const total: number = 3 * rows;
  const answer: Float64Array = new Float64Array(total);
  const residual: Float64Array = Float64Array.from(load);
  const direction: Float64Array = new Float64Array(total);
  const preconditioned: Float64Array = new Float64Array(total);
  const product: Float64Array = new Float64Array(total);
  let l0: number = 0;
  let l1: number = 0;
  let l2: number = 0;
  let pw0: number = 0;
  let pw1: number = 0;
  let pw2: number = 0;
  for (let i: number = 0, at: number = 0; i < rows; ++i, at += 3) {
    const d: number = diagonal[i]!;
    const r0: number = residual[at]!;
    const r1: number = residual[at + 1]!;
    const r2: number = residual[at + 2]!;
    const z0: number = r0 / d;
    const z1: number = r1 / d;
    const z2: number = r2 / d;
    direction[at] = z0;
    direction[at + 1] = z1;
    direction[at + 2] = z2;
    l0 = l0 + r0 * r0;
    l1 = l1 + r1 * r1;
    l2 = l2 + r2 * r2;
    pw0 = pw0 + r0 * z0;
    pw1 = pw1 + r1 * z1;
    pw2 = pw2 + r2 * z2;
  }
  let g0: number = tolerance * l0;
  let g1: number = tolerance * l1;
  let g2: number = tolerance * l2;

  for (let pass: number = 0; pass < limit; ++pass) {
    if (!(l0 > g0) && !(l1 > g1) && !(l2 > g2)) break;
    let e0: number = 0;
    let e1: number = 0;
    let e2: number = 0;
    for (let i: number = 0, at: number = 0; i < rows; ++i, at += 3) {
      const d: number = diagonal[i]!;
      const x0: number = direction[at]!;
      const x1: number = direction[at + 1]!;
      const x2: number = direction[at + 2]!;
      let p0: number = d * x0;
      let p1: number = d * x1;
      let p2: number = d * x2;
      const end: number = start[i + 1]!;
      for (let e: number = start[i]!; e < end; ++e) {
        const other: number = 3 * neighbour[e]!;
        const w: number = coupling[e]!;
        p0 = p0 - w * direction[other]!;
        p1 = p1 - w * direction[other + 1]!;
        p2 = p2 - w * direction[other + 2]!;
      }
      product[at] = p0;
      product[at + 1] = p1;
      product[at + 2] = p2;
      e0 = e0 + x0 * p0;
      e1 = e1 + x1 * p1;
      e2 = e2 + x2 * p2;
    }
    if (!(e0 > 0)) g0 = Infinity;
    if (!(e1 > 0)) g1 = Infinity;
    if (!(e2 > 0)) g2 = Infinity;
    const s0: number = l0 > g0 ? pw0 / e0 : 0;
    const s1: number = l1 > g1 ? pw1 / e1 : 0;
    const s2: number = l2 > g2 ? pw2 / e2 : 0;
    l0 = 0;
    l1 = 0;
    l2 = 0;
    let n0: number = 0;
    let n1: number = 0;
    let n2: number = 0;
    for (let i: number = 0, at: number = 0; i < rows; ++i, at += 3) {
      const d: number = diagonal[i]!;
      answer[at] = answer[at]! + s0 * direction[at]!;
      const r0: number = residual[at]! - s0 * product[at]!;
      const z0: number = r0 / d;
      residual[at] = r0;
      preconditioned[at] = z0;
      l0 = l0 + r0 * r0;
      n0 = n0 + r0 * z0;

      answer[at + 1] = answer[at + 1]! + s1 * direction[at + 1]!;
      const r1: number = residual[at + 1]! - s1 * product[at + 1]!;
      const z1: number = r1 / d;
      residual[at + 1] = r1;
      preconditioned[at + 1] = z1;
      l1 = l1 + r1 * r1;
      n1 = n1 + r1 * z1;

      answer[at + 2] = answer[at + 2]! + s2 * direction[at + 2]!;
      const r2: number = residual[at + 2]! - s2 * product[at + 2]!;
      const z2: number = r2 / d;
      residual[at + 2] = r2;
      preconditioned[at + 2] = z2;
      l2 = l2 + r2 * r2;
      n2 = n2 + r2 * z2;
    }
    const b0: number = pw0 > 0 ? n0 / pw0 : 0;
    const b1: number = pw1 > 0 ? n1 / pw1 : 0;
    const b2: number = pw2 > 0 ? n2 / pw2 : 0;
    pw0 = n0;
    pw1 = n1;
    pw2 = n2;
    if (pass + 1 === limit) break;
    if (!(l0 > g0) && !(l1 > g1) && !(l2 > g2)) break;
    for (let i: number = 0, at: number = 0; i < rows; ++i, at += 3) {
      direction[at] = preconditioned[at]! + b0 * direction[at]!;
      direction[at + 1] = preconditioned[at + 1]! + b1 * direction[at + 1]!;
      direction[at + 2] = preconditioned[at + 2]! + b2 * direction[at + 2]!;
    }
  }
  return answer;
}

function solveCsr1(
  diagonal: Float64Array,
  start: Int32Array,
  neighbour: Int32Array,
  coupling: Float64Array,
  load: Float64Array,
  tolerance: number,
  limit: number,
): Float64Array {
  const rows: number = diagonal.length;
  const answer: Float64Array = new Float64Array(rows);
  const residual: Float64Array = Float64Array.from(load);
  const direction: Float64Array = new Float64Array(rows);
  const preconditioned: Float64Array = new Float64Array(rows);
  const product: Float64Array = new Float64Array(rows);
  let left: number = 0;
  let power: number = 0;
  for (let i: number = 0; i < rows; ++i) {
    const r: number = residual[i]!;
    const z: number = r / diagonal[i]!;
    direction[i] = z;
    left = left + r * r;
    power = power + r * z;
  }
  let goal: number = tolerance * left;

  for (let pass: number = 0; pass < limit; ++pass) {
    if (!(left > goal)) break;
    let energy: number = 0;
    for (let i: number = 0; i < rows; ++i) {
      const x: number = direction[i]!;
      let p: number = diagonal[i]! * x;
      const end: number = start[i + 1]!;
      for (let e: number = start[i]!; e < end; ++e)
        p = p - coupling[e]! * direction[neighbour[e]!]!;
      product[i] = p;
      energy = energy + x * p;
    }
    if (!(energy > 0)) goal = Infinity;
    const step: number = left > goal ? power / energy : 0;
    left = 0;
    let next: number = 0;
    for (let i: number = 0; i < rows; ++i) {
      answer[i] = answer[i]! + step * direction[i]!;
      const r: number = residual[i]! - step * product[i]!;
      const z: number = r / diagonal[i]!;
      residual[i] = r;
      preconditioned[i] = z;
      left = left + r * r;
      next = next + r * z;
    }
    const beta: number = power > 0 ? next / power : 0;
    power = next;
    if (pass + 1 === limit || !(left > goal)) break;
    for (let i: number = 0; i < rows; ++i)
      direction[i] = preconditioned[i]! + beta * direction[i]!;
  }
  return answer;
}

function solveCsrGeneric(
  diagonal: Float64Array,
  start: Int32Array,
  neighbour: Int32Array,
  coupling: Float64Array,
  load: Float64Array,
  channels: number,
  tolerance: number,
  limit: number,
): Float64Array {
  const rows: number = diagonal.length;
  const total: number = rows * channels;
  const answer: Float64Array = new Float64Array(total);
  const residual: Float64Array = Float64Array.from(load);
  const direction: Float64Array = new Float64Array(total);
  const preconditioned: Float64Array = new Float64Array(total);
  const product: Float64Array = new Float64Array(total);
  const left: Float64Array = new Float64Array(channels);
  const power: Float64Array = new Float64Array(channels);
  const next: Float64Array = new Float64Array(channels);
  const energy: Float64Array = new Float64Array(channels);
  const step: Float64Array = new Float64Array(channels);
  for (let i: number = 0, k: number = 0; i < rows; ++i) {
    const d: number = diagonal[i]!;
    for (let c: number = 0; c < channels; ++c, ++k) {
      const r: number = residual[k]!;
      const z: number = r / d;
      direction[k] = z;
      left[c] = left[c]! + r * r;
      power[c] = power[c]! + r * z;
    }
  }
  const goal: Float64Array = left.map(
    (value: number): number => tolerance * value,
  );

  for (let pass: number = 0; pass < limit; ++pass) {
    let active: boolean = false;
    for (let c: number = 0; c < channels; ++c) {
      if (left[c]! > goal[c]!) {
        active = true;
        break;
      }
    }
    if (!active) break;
    energy.fill(0);
    for (let i: number = 0; i < rows; ++i) {
      const at: number = channels * i;
      const d: number = diagonal[i]!;
      for (let c: number = 0; c < channels; ++c)
        product[at + c] = d * direction[at + c]!;
      const end: number = start[i + 1]!;
      for (let e: number = start[i]!; e < end; ++e) {
        const other: number = channels * neighbour[e]!;
        const w: number = coupling[e]!;
        for (let c: number = 0; c < channels; ++c)
          product[at + c] = product[at + c]! - w * direction[other + c]!;
      }
      for (let c: number = 0; c < channels; ++c)
        energy[c] = energy[c]! + direction[at + c]! * product[at + c]!;
    }
    for (let c: number = 0; c < channels; ++c) {
      if (!(energy[c]! > 0)) goal[c] = Infinity;
      step[c] = left[c]! > goal[c]! ? power[c]! / energy[c]! : 0;
    }
    left.fill(0);
    next.fill(0);
    for (let i: number = 0, k: number = 0; i < rows; ++i) {
      const d: number = diagonal[i]!;
      for (let c: number = 0; c < channels; ++c, ++k) {
        const s: number = step[c]!;
        answer[k] = answer[k]! + s * direction[k]!;
        const r: number = residual[k]! - s * product[k]!;
        const z: number = r / d;
        residual[k] = r;
        preconditioned[k] = z;
        left[c] = left[c]! + r * r;
        next[c] = next[c]! + r * z;
      }
    }
    for (let c: number = 0; c < channels; ++c) {
      step[c] = power[c]! > 0 ? next[c]! / power[c]! : 0;
      power[c] = next[c]!;
    }
    if (pass + 1 === limit) break;
    let more: boolean = false;
    for (let c: number = 0; c < channels; ++c) {
      if (left[c]! > goal[c]!) {
        more = true;
        break;
      }
    }
    if (!more) break;
    for (let i: number = 0, k: number = 0; i < rows; ++i)
      for (let c: number = 0; c < channels; ++c, ++k)
        direction[k] = preconditioned[k]! + step[c]! * direction[k]!;
  }
  return answer;
}

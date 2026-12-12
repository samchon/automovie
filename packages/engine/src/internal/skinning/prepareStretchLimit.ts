import type { prepareSkinPoisson } from "./prepareSkinPoisson";
/**
 * Descend the integrated squared excess of the largest principal stretch.
 * The skin's screened operator distributes each face's correction over its
 * neighbours. A symmetric multigrid cycle supplies the descent direction.
 * All history here belongs to iterations within a single pose.
 */
export function prepareStretchLimit(
  faces: Int32Array,
  inverse: Float64Array,
  active: Int32Array,
  maximum: number,
  solve: ReturnType<ReturnType<typeof prepareSkinPoisson>>,
): (positions: Float64Array, shift: Float64Array, rhs: Float64Array) => void {
  const previous: Float64Array = new Float64Array(
    inverse.length === 0 ? 0 : active.length * 3,
  );
  const threshold: number = maximum * maximum * (1 + 64 * Number.EPSILON);
  return (
    positions: Float64Array,
    shift: Float64Array,
    rhs: Float64Array,
  ): void => {
    for (let pass: number = 0; pass < 32; ++pass) {
      rhs.fill(0);
      let violated: boolean = false;
      for (let t: number = 0; t < faces.length; t += 3)
        if (inverse[t]) project(t);
      if (!violated) return;
      solve(rhs, shift, true);
      // Nesterov's k/(k+3) extrapolation, indexed from zero.
      const momentum: number = pass / (pass + 3);
      for (let row: number = 0; row < active.length; ++row)
        for (let d: number = 0; d < 3; ++d) {
          const index: number = 3 * active[row]! + d;
          const last: number = 3 * row + d;
          const value: number = shift[index]!;
          shift[index] = value + momentum * (value - previous[last]!);
          previous[last] = value;
        }

      function project(t: number): void {
        const a: number = faces[t]!;
        const b: number = faces[t + 1]!;
        const c: number = faces[t + 2]!;
        const x: number = edge(a, b, 0);
        const y: number = edge(a, b, 1);
        const z: number = edge(a, b, 2);
        const u: number = edge(a, c, 0);
        const v: number = edge(a, c, 1);
        const w: number = edge(a, c, 2);
        const h: number = inverse[t]!;
        const q: number = inverse[t + 1]!;
        const r: number = inverse[t + 2]!;
        const l: number = q * x + r * u;
        const m: number = q * y + r * v;
        const n: number = q * z + r * w;
        // Symmetric 2 by 2 Gram matrix of the two deformed material axes.
        const xx: number = h * h * (x * x + y * y + z * z);
        const xy: number = h * (x * l + y * m + z * n);
        const yy: number = l * l + m * m + n * n;
        const eigenvalue: number =
          0.5 * (xx + yy + Math.sqrt((xx - yy) ** 2 + 4 * xy * xy));
        if (eigenvalue <= threshold) return;
        violated = true;
        let i: number = xx > yy ? eigenvalue - yy : xy;
        let j: number = xx > yy ? xy : eigenvalue - xx;
        const length: number = Math.sqrt(i * i + j * j);
        if (length > 0) {
          i /= length;
          j /= length;
        } else i = 1;
        const ob: number = h * i + q * j;
        const oc: number = r * j;
        const oa: number = -ob - oc;

        // Area = 1/(2 h r). The coordinate derivative is the coefficient
        // of this corner times the normalized image of the major axis.
        const scale: number =
          (1 - maximum / Math.sqrt(eigenvalue)) / (2 * h * r);
        const dx: number = scale * (ob * x + oc * u);
        const dy: number = scale * (ob * y + oc * v);
        const dz: number = scale * (ob * z + oc * w);
        move(a, oa);
        move(b, ob);
        move(c, oc);
        function move(index: number, share: number): void {
          const base: number = 3 * index;
          rhs[base] = rhs[base]! - share * dx;
          rhs[base + 1] = rhs[base + 1]! - share * dy;
          rhs[base + 2] = rhs[base + 2]! - share * dz;
        }
      }
    }
    function edge(i: number, j: number, d: number): number {
      const a: number = 3 * i + d;
      const b: number = 3 * j + d;
      return positions[b]! - positions[a]! + (shift[b]! - shift[a]!);
    }
  };
}

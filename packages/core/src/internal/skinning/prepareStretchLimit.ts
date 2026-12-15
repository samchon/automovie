import type { ISkinFreeCorner } from "./ISkinFreeCorner";
import { prepareSkinFixedEdge } from "./prepareSkinFixedEdge";
import { projectSkinInclination } from "./projectSkinInclination";

/**
 * Minimize the area-weighted squared distance of every triangle's
 * differential to the orientation cone and the spectral norm ball,
 * once per pose. When the two constraints conflict and the combined
 * solve ends infeasible, run an extension-only phase to restore the
 * length bound. A vertex can affect only its incident triangles. Keep
 * that support through extrapolation within the pose. See Human's
 * docs/sources/posed-surface-strain.md.
 */
export function prepareStretchLimit(
  faces: Int32Array,
  inverse: Float64Array,
  area: Float64Array,
  active: Int32Array,
  step: Float64Array,
  mate: Int32Array,
  coupling: Float64Array,
  maximum: number,
): () => (
  positions: Float64Array,
  shift: Float64Array,
  rhs: Float64Array,
  frames?: Float64Array,
) => void {
  const anchors: Map<number, ISkinFreeCorner> = new Map();
  const first: Int32Array = new Int32Array(step.length).fill(-1);
  const next: Int32Array = new Int32Array(faces.length);
  for (let t: number = 0; t < faces.length; t += 3) {
    if (!area[t / 3]) continue;
    let free: number = -1;
    for (let k: number = t; k < t + 3; ++k) {
      const i: number = faces[k]!;
      if (!step[i]) continue;
      free = free === -1 ? k : -2;
      next[k] = first[i]!;
      first[i] = k;
    }
    if (free >= 0) {
      // In material coordinates the barycentric gradient is normal to
      // the opposite edge. Rotating the columns leaves their norm intact.
      const h: number = inverse[t]!;
      const q: number = inverse[t + 1]!;
      const r: number = inverse[t + 2]!;
      const x: number = free === t ? -h : free === t + 1 ? h : 0;
      const y: number = free === t ? -q - r : free === t + 1 ? q : r;
      const length: number = Math.hypot(x, y);
      anchors.set(t / 3, {
        vertex: faces[free]!,
        x: x / length,
        y: y / length,
        length,
      });
    }
  }
  const threshold: number = maximum * maximum * (1 + 64 * Number.EPSILON);
  const minimum: number = 1 / maximum;
  const slope: number = (maximum - minimum) / 2;
  const roundoff: number = 64 * Number.EPSILON * maximum;
  // Nesterov's objective bound falls as 4/(k+1)^2. Bound the work on
  // inconsistent anchors at the squared relative tolerance of the fit.
  const budget: number = Math.ceil(2 / Math.sqrt(1e-6));
  const inertia: number[] = [];
  return () => {
    const previous: Float64Array = new Float64Array(3 * active.length);
    const origin: Float64Array = new Float64Array(previous.length);
    const live: Uint8Array = new Uint8Array(first.length);
    const vertices: Int32Array = new Int32Array(active.length);
    const queued: Uint8Array = new Uint8Array(area.length);
    const triangles: Int32Array = new Int32Array(area.length);
    const residual: Float64Array = new Float64Array(6);
    // A posed edge is its initial difference plus the difference of the
    // current shifts. Keep that grouping through restarts and line searches.
    const edges: Float64Array = new Float64Array(6 * area.length);
    const fixed: Map<number, ReturnType<typeof prepareSkinFixedEdge>> = new Map();
    return (
      positions: Float64Array,
      shift: Float64Array,
      rhs: Float64Array,
      frames?: Float64Array,
    ): void => {
      // Each call starts a pose; fixed edges are invariant across both phases.
      fixed.clear();
      for (let f: number = 0; f < area.length; ++f) {
        if (!area[f]) continue;
        const a: number = 3 * faces[3 * f]!;
        const b: number = 3 * faces[3 * f + 1]!;
        const c: number = 3 * faces[3 * f + 2]!;
        for (let d: number = 0; d < 3; ++d) {
          const origin: number = positions[a + d]!;
          edges[6 * f + d] = positions[b + d]! - origin;
          edges[6 * f + 3 + d] = positions[c + d]! - origin;
        }
      }
      if (frames) {
        if (!solve(frames)) solve();
      } else solve();

      function solve(activeFrames?: Float64Array): boolean {
        // Equal simultaneous projections of the same differential: three
        // possible blocks per triangle, two terms each. An extension-only
        // phase uses divisor 3. See
        // https://github.com/DKFZ-OpenMedPhys/SupPy/blob/8926ae59ee04caeedd8eb1631fdf6fbf5b01fdbd/suppy/projections/_projection_methods.py#L282-L355
        const divisor: number = activeFrames ? 6 : 3;
        let rows: number = 0;
        let count: number = 0;
        let violated: boolean = false;
        let feasible: boolean = false;
        let target: number = 0;
        let energy: number = 0;
        let iteration: number = 0;
        for (let pass: number = 0; ; ++pass) {
          violated = false;
          energy = 0;
          const end: number = count;
          if (pass === 0) {
            for (let f: number = 0; f < area.length; ++f)
              if (area[f]) project(f);
          } else for (let k: number = 0; k < end; ++k) project(triangles[k]!);
          if (!violated) {
            feasible = true;
            if (rows) clip();
            break;
          }
          if (pass === 0 || iteration === budget) {
            if (pass > 0) {
              if (energy >= target) break;
              restart();
            }
            target = energy / Math.E;
            iteration = 0;
          }
          if (inertia.length === iteration)
            inertia.push(iteration / (iteration + 3));
          const momentum: number = inertia[iteration++]!;
          let changed: boolean = false;
          for (let row: number = 0; row < rows; ++row) {
            const i: number = vertices[row]!;
            // Activation touches both members of a coupled block. Otherwise
            // both forces are zero and only extrapolation moves this row.
            const forced: boolean = live[i] === 2;
            live[i] = 1;
            for (let d: number = 0; d < 3; ++d) {
              const index: number = 3 * i + d;
              const last: number = 3 * row + d;
              const value: number = forced
                ? shift[index]! - (step[i]! * rhs[index]! +
                    coupling[i]! * rhs[3 * mate[i]! + d]!) / divisor
                : shift[index]!;
              const result: number = value + momentum * (value - previous[last]!);
              if (result !== shift[index]) changed = true;
              shift[index] = result;
              previous[last] = value;
            }
          }
          if (!changed) break;
        }
        for (let i: number = 0; i < rows; ++i) live[vertices[i]!] = 0;
        for (let i: number = 0; i < count; ++i) queued[triangles[i]!] = 0;
        return feasible;

        // The bound is convex along the segment from this restart to
        // a feasible correction. Keep the first feasible point on this ray.
        function clip(): void {
          for (let row: number = 0; row < rows; ++row)
            for (let d: number = 0; d < 3; ++d)
              previous[3 * row + d] = shift[3 * vertices[row]! + d]!;
          let low: number = 0;
          let high: number = 1;
          while (high - low > Math.sqrt(Number.EPSILON)) {
            const mid: number = (low + high) / 2;
            interpolate(mid);
            violated = false;
            for (let i: number = 0; i < count && !violated; ++i)
              project(triangles[i]!, true);
            if (violated) low = mid;
            else high = mid;
          }
          interpolate(high);
        }

        function interpolate(t: number): void {
          for (let row: number = 0; row < rows; ++row)
            for (let d: number = 0; d < 3; ++d) {
              const k: number = 3 * row + d;
              shift[3 * vertices[row]! + d] =
                (1 - t) * origin[k]! + t * previous[k]!;
            }
        }

        // Restarting drops all momentum. Only the blocks supporting the
        // current gradient can change before a new constraint activates.
        function restart(): void {
          for (let k: number = 0; k < count; ++k) queued[triangles[k]!] = 0;
          count = 0;
          const end: number = rows;
          rows = 0;
          for (let k: number = 0; k < end; ++k) {
            const i: number = vertices[k]!;
            if (live[i] === 2) include(i);
            else live[i] = 0;
          }
        }

        function activate(index: number): void {
          if (live[index] === 2) return;
          touch(index);
          if (mate[index] !== index) touch(mate[index]!);
        }

        function touch(index: number): void {
          if (live[index] === 2) return;
          const i: number = 3 * index;
          rhs[i] = 0;
          rhs[i + 1] = 0;
          rhs[i + 2] = 0;
          if (!live[index]) include(index);
          live[index] = 2;
        }

        function include(index: number): void {
          for (let k: number = first[index]!; k !== -1; k = next[k]!) {
            const face: number = Math.floor(k / 3);
            if (queued[face]) continue;
            queued[face] = 1;
            triangles[count++] = face;
          }
          for (let d: number = 0; d < 3; ++d) {
            const value: number = shift[3 * index + d]!;
            origin[3 * rows + d] = value;
            previous[3 * rows + d] = value;
          }
          vertices[rows++] = index;
        }

        function project(f: number, probe: boolean = false): void {
          const t: number = 3 * f;
          const a: number = faces[t]!;
          const b: number = faces[t + 1]!;
          const c: number = faces[t + 2]!;
          const x: number = edges[6 * f]! + (shift[3 * b]! - shift[3 * a]!);
          const y: number = edges[6 * f + 1]! + (shift[3 * b + 1]! - shift[3 * a + 1]!);
          const z: number = edges[6 * f + 2]! + (shift[3 * b + 2]! - shift[3 * a + 2]!);
          const u: number = edges[6 * f + 3]! + (shift[3 * c]! - shift[3 * a]!);
          const v: number = edges[6 * f + 4]! + (shift[3 * c + 1]! - shift[3 * a + 1]!);
          const w: number = edges[6 * f + 5]! + (shift[3 * c + 2]! - shift[3 * a + 2]!);
          const h: number = inverse[t]!;
          const q: number = inverse[t + 1]!;
          const r: number = inverse[t + 2]!;
          const l: number = q * x + r * u;
          const m: number = q * y + r * v;
          const n: number = q * z + r * w;
          const hx: number = h * x;
          const hy: number = h * y;
          const hz: number = h * z;
          if (activeFrames) {
            const distance: number = projectSkinInclination(
              residual,
              activeFrames,
              9 * f,
              minimum,
              slope,
              roundoff,
              hx,
              hy,
              hz,
              l,
              m,
              n,
            );
            if (distance) {
              violated = true;
              if (probe) return;
              energy += area[f]! * distance;
              apply(a, -h, -q - r, area[f]!);
              apply(b, h, q, area[f]!);
              apply(c, 0, r, area[f]!);
            }
          }
          const xx: number = hx * hx + hy * hy + hz * hz;
          const yy: number = l * l + m * m + n * n;
          const trace: number = xx + yy;
          if (trace <= threshold) return;
          const xy: number = hx * l + hy * m + hz * n;
          const gap: number = Math.sqrt((xx - yy) ** 2 + 4 * xy * xy);
          const largest: number = 0.5 * (trace + gap);
          if (largest <= threshold) return;
          const anchor: ISkinFreeCorner | undefined = anchors.get(f);
          if (anchor) {
            const s: number = anchor.x;
            const yAxis: number = anchor.y;
            let read: ReturnType<typeof prepareSkinFixedEdge> | undefined = fixed.get(
              f,
            );
            if (!read) {
              read = prepareSkinFixedEdge(
                maximum,
                yAxis * hx - s * l,
                yAxis * hy - s * m,
                yAxis * hz - s * n,
              );
              fixed.set(f, read);
            }
            const distance: number = read(
              residual,
              s * hx + yAxis * l,
              s * hy + yAxis * m,
              s * hz + yAxis * n,
            );
            if (distance <= roundoff * roundoff) return;
            violated = true;
            if (probe) return;
            energy += area[f]! * distance;
            const force: number = area[f]! * anchor.length;
            activate(anchor.vertex);
            for (let d: number = 0; d < 3; ++d) {
              const index: number = 3 * anchor.vertex + d;
              rhs[index] = rhs[index]! + force * residual[d]!;
            }
            return;
          }
          violated = true;
          if (probe) return;
          let i: number = xx > yy ? largest - yy : xy;
          let j: number = xx > yy ? xy : largest - xx;
          const length: number = Math.sqrt(i * i + j * j);
          if (length > 0) {
            i /= length;
            j /= length;
          } else i = 1;
          const smallest: number = 0.5 * (trace - gap);
          const directions: number = smallest > threshold ? 2 : 1;
          for (let k: number = 0; k < directions; ++k) {
            const s: number = k === 0 ? i : -j;
            const t: number = k === 0 ? j : i;
            const ob: number = h * s + q * t;
            const oc: number = r * t;
            const sigma: number = Math.sqrt(k === 0 ? largest : smallest);
            const excess: number = sigma - maximum;
            const force: number = area[f]! * excess;
            energy += force * excess;
            const scale: number = force / sigma;
            const dx: number = scale * (ob * x + oc * u);
            const dy: number = scale * (ob * y + oc * v);
            const dz: number = scale * (ob * z + oc * w);
            add(a, -ob - oc, dx, dy, dz);
            add(b, ob, dx, dy, dz);
            add(c, oc, dx, dy, dz);
          }
        }

        function add(index: number, share: number, dx: number, dy: number, dz: number): void {
          if (!step[index] || !share) return;
          const base: number = 3 * index;
          activate(index);
          rhs[base] = rhs[base]! + share * dx;
          rhs[base + 1] = rhs[base + 1]! + share * dy;
          rhs[base + 2] = rhs[base + 2]! + share * dz;
        }

        function apply(index: number, first: number, second: number, weight: number): void {
          if (!step[index]) return;
          activate(index);
          for (let d: number = 0; d < 3; ++d) {
            const i: number = 3 * index + d;
            rhs[i] = rhs[i]! + weight *
              (first * residual[d]! + second * residual[3 + d]!);
          }
        }
      }
    };
  };
}

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { bracketedCrossing } from "../numeric-search/bracketedSearch/bracketedCrossing";
import { squareOf } from "../scalar-arithmetic/squareOf";
import type { ISkinFreeCorner } from "./ISkinFreeCorner";
import type { ISkinMiss } from "./ISkinMiss";
import { PACKED_FACES } from "./PACKED_FACES";
import { PAGE_SIZE } from "./PAGE_SIZE";
import { prepareSkinFixedEdge } from "./prepareSkinFixedEdge";
import { projectSkinInclination } from "./projectSkinInclination";

/**
 * Minimize the area-weighted squared distance of every triangle's
 * differential to the orientation cone and the spectral norm ball,
 * once per pose. When the two constraints conflict and the combined
 * solve ends infeasible, run an extension-only phase to restore the
 * length bound. A vertex can affect only its incident triangles. Keep
 * that support through extrapolation within the pose.
 *
 * A fixed edge or wholly fixed face over the bound is proven before any
 * iteration and reported as stretched. The other triangles are limited all the
 * same. The last crossing of the bound on the way to a feasible correction is
 * closed by `bracketedCrossing`, which interpolates inside its bracket.
 *
 * References: Wang et al., "Multi-Resolution Isotropic Strain Limiting", 2010,
 * section 3; PositionBasedDynamics at 10a70bc1,
 * `solve_StrainTriangleConstraint`; N. Parikh and S. Boyd, "Proximal
 * Algorithms", section 6.7, for the projection on the spectral norm ball;
 * O. Fercoq and Z. Qu, arXiv:1709.02300, Algorithm 3, for the restarts;
 * SupPy at 8926ae59, `_projection_methods.py` L282-L355, for the simultaneous
 * projection.
 *
 * @reference [SupPy](https://github.com/DKFZ-OpenMedPhys/SupPy): the weights of
 * simultaneous projections
 * @reference [PositionBasedDynamics](https://github.com/InteractiveComputerGraphics/PositionBasedDynamics):
 * the strain constraint of a triangle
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
) => Pick<ISkinMiss, "stretched" | "leaned"> {
  const anchors: Map<number, ISkinFreeCorner> = new Map();
  const first: Int32Array = new Int32Array(step.length).fill(-1);
  const next: Int32Array = new Int32Array(faces.length);
  let activeFaceCount: number = 0;
  for (let f: number = 0; f < area.length; ++f) if (area[f]) ++activeFaceCount;
  const activeFaces: Int32Array = new Int32Array(activeFaceCount);
  let activeFaceWrite: number = 0;
  /** The faces no vertex of which can move. */
  const pinned: number[] = [];
  for (let t: number = 0; t < faces.length; t += 3) {
    const faceIndex: number = t / 3;
    if (!area[faceIndex]) continue;
    activeFaces[activeFaceWrite++] = faceIndex;
    let free: number = -1;
    for (let k: number = t; k < t + 3; ++k) {
      const i: number = faces[k]!;
      if (!step[i]) continue;
      free = free === -1 ? k : -2;
      next[k] = first[i]!;
      first[i] = k;
    }
    if (free === -1) pinned.push(faceIndex);
    if (free >= 0) {
      // In material coordinates the barycentric gradient is normal to
      // the opposite edge. Rotating the columns leaves their norm intact.
      const h: number = inverse[t]!;
      const q: number = inverse[t + 1]!;
      const r: number = inverse[t + 2]!;
      const x: number = free === t ? -h : free === t + 1 ? h : 0;
      const y: number = free === t ? -q - r : free === t + 1 ? q : r;
      const length: number = hypotBinary64(x, y);
      anchors.set(faceIndex, {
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
    /** The row of each vertex that is live. */
    const rowOf: Int32Array = new Int32Array(first.length);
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
    ): Pick<ISkinMiss, "stretched" | "leaned"> => {
      // Each call starts a pose; fixed edges are invariant across both phases.
      fixed.clear();
      for (let af: number = 0; af < activeFaceCount; ++af) {
        const f: number = activeFaces[af]!;
        const a: number = 3 * faces[3 * f]!;
        const b: number = 3 * faces[3 * f + 1]!;
        const c: number = 3 * faces[3 * f + 2]!;
        for (let d: number = 0; d < 3; ++d) {
          const origin: number = positions[a + d]!;
          edges[6 * f + d] = positions[b + d]! - origin;
          edges[6 * f + 3 + d] = positions[c + d]! - origin;
        }
      }
      // What no free vertex can change is proven over the limit before any
      // iteration: an edge between two fixed vertices, or a whole fixed face.
      const apart: boolean = overstretched(shift);
      if (frames && solve(frames)) return { stretched: apart, leaned: false };
      const held: boolean = solve();
      return { stretched: !held || apart, leaned: frames !== undefined };

      /** Whether what the fixed vertices alone decide is over the limit. */
      function overstretched(shift: Float64Array): boolean {
        for (const [f, anchor] of anchors) {
          // Across the free vertex's gradient, the differential reads the fixed edge only.
          columns(shift, f);
          let square: number = 0;
          for (let d: number = 0; d < 3; ++d) {
            const k: number = anchor.y * residual[d]! - anchor.x * residual[3 + d]!;
            square += k * k;
          }
          if (square > threshold) return true;
        }
        for (const f of pinned) {
          columns(shift, f);
          let xx: number = 0;
          let yy: number = 0;
          let xy: number = 0;
          for (let d: number = 0; d < 3; ++d) {
            xx += residual[d]! * residual[d]!;
            yy += residual[3 + d]! * residual[3 + d]!;
            xy += residual[d]! * residual[3 + d]!;
          }
          const gap: number = Math.sqrt(squareOf(xx - yy) + 4 * xy * xy);
          if (0.5 * (xx + yy + gap) > threshold) return true;
        }
        return false;
      }

      /** Write the two columns of a face's posed differential into the scratch row. */
      function columns(shift: Float64Array, f: number): void {
        const t: number = 3 * f;
        for (let d: number = 0; d < 3; ++d) {
          const origin: number = shift[3 * faces[t]! + d]!;
          const first: number = edges[6 * f + d]! + (shift[3 * faces[t + 1]! + d]! - origin);
          const second: number = edges[6 * f + 3 + d]! + (shift[3 * faces[t + 2]! + d]! - origin);
          residual[d] = inverse[t]! * first;
          residual[3 + d] = inverse[t + 1]! * first + inverse[t + 2]! * second;
        }
      }

      function solve(activeFrames?: Float64Array): boolean {
        // Equal simultaneous projections of the same differential: three
        // possible blocks per triangle, two terms each. An extension-only
        // phase uses divisor 3. See
        // https://github.com/DKFZ-OpenMedPhys/SupPy/blob/8926ae59ee04caeedd8eb1631fdf6fbf5b01fdbd/suppy/projections/_projection_methods.py#L282-L355
        const divisor: number = activeFrames ? 6 : 3;
        // Only this phase references the pages. A fallback starts with a
        // fresh layout and need not wait for collection of the first one.
        const pages: Float64Array[] = [];
        const stride: number = activeFrames ? 21 : 12;
        let packed: number = 0;
        let contiguous: boolean = true;
        let rows: number = 0;
        let count: number = 0;
        let violated: boolean = false;
        /** The last probed triangle's reading over its bound. */
        let margin: number = 0;
        let feasible: boolean = false;
        let target: number = 0;
        let energy: number = 0;
        let iteration: number = 0;
        for (let pass: number = 0;; ++pass) {
          violated = false;
          energy = 0;
          const end: number = count;
          if (pass === 0) {
            for (let af: number = 0; af < activeFaceCount; ++af)
              project(activeFaces[af]!);
          } else {
            // Activation appends to the queue. Freeze the current end and
            // preserve accumulation order, including the uncached tail.
            const stop: number = contiguous ? 0 : Math.min(end, PACKED_FACES);
            for (let start: number = 0; start < stop; start += PAGE_SIZE) {
              const index: number = start / PAGE_SIZE;
              pages[index] ??= new Float64Array(
                stride * Math.min(PAGE_SIZE, area.length - start),
              );
              const page: Float64Array = pages[index];
              const until: number = Math.min(stop, start + PAGE_SIZE);
              for (; packed < until; ++packed)
                gather(triangles[packed]!, page, stride * (packed - start));
              for (let k: number = start; k < until; ++k)
                project(triangles[k]!, false, page, stride * (k - start));
            }
            for (let k: number = stop; k < end; ++k) project(triangles[k]!);
          }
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
              const result: number = value +
                momentum * (value -
                previous[last]!);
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

        // The bound of each triangle is convex along the segment from this restart
        // to a feasible correction, so once it holds it holds up to there. Keep the
        // first point on this ray where all of them hold: only a triangle that is
        // still too long there moves it on. The last walk proves the point.
        function clip(): void {
          for (let row: number = 0; row < rows; ++row)
            for (let d: number = 0; d < 3; ++d)
              previous[3 * row + d] = shift[3 * vertices[row]! + d]!;
          let share: number = 0;
          let verifyUntil: number = count;
          for (let pass: number = 0; verifyUntil > 0 && share < 1 && pass <= count; ++pass) {
            let lastAdvanced: number = 0;
            for (let i: number = 0; i < verifyUntil; ++i) {
              const face: number = triangles[i]!;
              const over: number = excess(face, share);
              if (over <= 0) continue;
              // False position inside the bracket, halved where it stalls.
              const next: number = bracketedCrossing({
                f: (t: number): number => excess(face, t),
                past: (value: number): boolean => value <= 0,
                low: share,
                high: 1,
                known: { low: over, high: excess(face, 1) },
                tolerance: Math.sqrt(Number.EPSILON),
              }).high;
              if (next <= share) {
                share = 1;
                lastAdvanced = 0;
                break;
              }
              share = next;
              lastAdvanced = i;
              if (share >= 1) {
                lastAdvanced = 0;
                break;
              }
            }
            verifyUntil = lastAdvanced;
          }
          for (let row: number = 0; row < rows; ++row) place(row, share);
        }

        /** How far one triangle is over its bound at a share of the ray, positive only there. */
        function excess(face: number, share: number): number {
          for (let k: number = 3 * face; k < 3 * face + 3; ++k)
            if (live[faces[k]!]) place(rowOf[faces[k]!]!, share);
          margin = 0;
          project(face, true);
          return margin;
        }

        function place(row: number, t: number): void {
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
          packed = 0;
          contiguous = true;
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
            // A consecutive prefix already streams through the source arrays.
            // Once a gap occurs, later appends cannot restore that property.
            if (contiguous && count > 0 && count < PACKED_FACES)
              contiguous = face === triangles[count - 1]! + 1;
            triangles[count++] = face;
          }
          for (let d: number = 0; d < 3; ++d) {
            const value: number = shift[3 * index + d]!;
            origin[3 * rows + d] = value;
            previous[3 * rows + d] = value;
          }
          rowOf[index] = rows;
          vertices[rows++] = index;
        }

        // Copy the phase-invariant inputs in queue order. Int32 vertex
        // indices are exact in doubles. Shifts stay live throughout.
        function gather(f: number, page: Float64Array, offset: number): void {
          for (let d: number = 0; d < 3; ++d) {
            page[offset + d] = faces[3 * f + d]!;
            page[offset + 3 + d] = inverse[3 * f + d]!;
          }
          for (let d: number = 0; d < 6; ++d)
            page[offset + 6 + d] = edges[6 * f + d]!;
          if (activeFrames)
            for (let d: number = 0; d < 9; ++d)
              page[offset + 12 + d] = activeFrames[9 * f + d]!;
        }

        function project(
          f: number,
          probe: boolean = false,
          page?: Float64Array,
          offset: number = 0,
        ): void {
          const t: number = 3 * f;
          const a: number = page ? page[offset]! | 0 : faces[t]!;
          const b: number = page ? page[offset + 1]! | 0 : faces[t + 1]!;
          const c: number = page ? page[offset + 2]! | 0 : faces[t + 2]!;
          const base: Float64Array = page ?? edges;
          const e: number = page ? offset + 6 : 6 * f;
          const x: number = base[e]! + (shift[3 * b]! - shift[3 * a]!);
          const y: number = base[e +
            1]! +
            (shift[3 * b +
            1]! -
            shift[3 * a +
            1]!);
          const z: number = base[e +
            2]! +
            (shift[3 * b +
            2]! -
            shift[3 * a +
            2]!);
          const u: number = base[e + 3]! + (shift[3 * c]! - shift[3 * a]!);
          const v: number = base[e +
            4]! +
            (shift[3 * c +
            1]! -
            shift[3 * a +
            1]!);
          const w: number = base[e +
            5]! +
            (shift[3 * c +
            2]! -
            shift[3 * a +
            2]!);
          const h: number = page ? page[offset + 3]! : inverse[t]!;
          const q: number = page ? page[offset + 4]! : inverse[t + 1]!;
          const r: number = page ? page[offset + 5]! : inverse[t + 2]!;
          const l: number = q * x + r * u;
          const m: number = q * y + r * v;
          const n: number = q * z + r * w;
          const hx: number = h * x;
          const hy: number = h * y;
          const hz: number = h * z;
          if (activeFrames) {
            const distance: number = projectSkinInclination(
              residual,
              page ?? activeFrames,
              page ? offset + 12 : 9 * f,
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
              if (probe) {
                margin = distance;
                return;
              }
              energy += area[f]! * distance;
              apply(a, -h, -q - r, area[f]!);
              apply(b, h, q, area[f]!);
              apply(c, 0, r, area[f]!);
            }
          }
          const xx: number = hx * hx + hy * hy + hz * hz;
          const yy: number = l * l + m * m + n * n;
          const trace: number = xx + yy;
          // A probe reads the stretch even within the bound, to interpolate.
          if (!probe && trace <= threshold) return;
          const xy: number = hx * l + hy * m + hz * n;
          const gap: number = Math.sqrt(squareOf(xx - yy) + 4 * xy * xy);
          const largest: number = 0.5 * (trace + gap);
          if (probe) margin = largest - threshold;
          if (largest <= threshold) return;
          const anchor: ISkinFreeCorner | undefined = anchors.get(f);
          if (anchor) {
            const s: number = anchor.x;
            const yAxis: number = anchor.y;
            let read: ReturnType<typeof prepareSkinFixedEdge> | undefined = fixed.get(
              f,
            );
            if (!read) {
              const kx: number = yAxis * hx - s * l;
              const ky: number = yAxis * hy - s * m;
              const kz: number = yAxis * hz - s * n;
              read = prepareSkinFixedEdge(maximum, kx, ky, kz);
              fixed.set(f, read);
            }
            const distance: number = read(
              residual,
              s * hx + yAxis * l,
              s * hy + yAxis * m,
              s * hz + yAxis * n,
            );
            if (distance <= roundoff * roundoff) {
              // As close as the fixed edge allows counts as within.
              if (probe) margin = 0;
              return;
            }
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

        function add(
          index: number,
          share: number,
          dx: number,
          dy: number,
          dz: number,
        ): void {
          if (!step[index] || !share) return;
          const base: number = 3 * index;
          activate(index);
          rhs[base] = rhs[base]! + share * dx;
          rhs[base + 1] = rhs[base + 1]! + share * dy;
          rhs[base + 2] = rhs[base + 2]! + share * dz;
        }

        function apply(
          index: number,
          first: number,
          second: number,
          weight: number,
        ): void {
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

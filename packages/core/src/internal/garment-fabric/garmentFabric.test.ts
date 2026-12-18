import { nclose } from "@automovie/config";
import type {
  IAutoMovieGarmentFabric,
  IAutoMovieGarmentPattern,
  IAutoMovieGarmentTopology,
  IAutoMovieVector2,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { AutoMovieCoreGarmentFabric as Fabric } from "../../garment/AutoMovieCoreGarmentFabric";
import { AutoMovieCoreGarmentSeams } from "../../garment/AutoMovieCoreGarmentSeams";

// Synthetic coefficients for independently checkable limits, not a material library.
const woven: IAutoMovieGarmentFabric = {
  id: "woven", density: 0.2, thickness: 0.001, warp: 800, weft: 400,
  shear: 50, bending: 0.02, damping: 0.5,
};
const knit: IAutoMovieGarmentFabric = {
  ...woven, id: "knit", warp: 80, weft: 40, shear: 5, bending: 0.002,
};
const normal: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
const warp: IAutoMovieVector2 = { x: 1, y: 0 };
// Binary64 roundoff budget for at most 64 triangle operations per observation.
const tolerance: number = 1e-10;

function patch(grain: IAutoMovieVector2): IAutoMovieGarmentPattern {
  return { panels: [{ id: "sample", grain, edges: [{
    id: "rim", opening: "rim", allowance: 0, points: [
      { x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 0.25 },
      { x: 0, y: 0.25 }, { x: 0, y: 0 },
    ],
  }] }] };
}

function strip(n: number, flip: boolean): IAutoMovieGarmentTopology {
  const flat: IAutoMovieVector2[] = [];
  const indices: number[] = [];
  const masses: number[] = new Array<number>(2 * n + 2).fill(0);
  for (let i: number = 0; i <= n; ++i) {
    flat.push({ x: i / n, y: 0 }, { x: i / n, y: 0.25 });
    if (i === n) continue;
    const a: number = 2 * i;
    if (flip) indices.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
    else indices.push(a, a + 2, a + 3, a, a + 3, a + 1);
  }
  for (const vertex of indices) masses[vertex]! += 0.05 / (6 * n);
  return { flat, indices, masses, panels: flat.map(() => "sample"),
    particles: flat.map((_, i: number): number => i), seams: [], rims: [] };
}

function admit<T>(result: Fabric.Result<T>): T {
  assert.ok(result.success, JSON.stringify(result));
  return result.value;
}

describe("garmentFabric", () => {
  it("retains the cut metric and mass through actual seam compilation", () => {
    const pattern = patch(warp);
    const topology = admit(AutoMovieCoreGarmentSeams.compile(pattern, [], woven.density));
    const reader = admit(Fabric.prepare(topology, pattern, woven));
    assert.ok(nclose(reader.mass, topology.masses.reduce((a: number, b: number): number => a + b), tolerance));
    const held = admit(reader.measure(
      topology.flat.map(({ x, y }) => ({ x: 1.1 * x, y, z: 0 })),
      new Array<IAutoMovieVector3>(topology.indices.length / 3).fill(normal),
    ));
    assert.ok(held.metrics.every((m) => nclose(m.warp, 1.1, tolerance)));
    assert.ok(nclose(held.bending, 0, tolerance));
  });

  it("uses independent packed workspaces and transmits no net force or torque", () => {
    const mesh = strip(4, false);
    const reader = admit(Fabric.prepare(mesh, patch(warp), woven));
    const solver = reader.potential();
    const p = Float64Array.from(mesh.flat.flatMap(({ x, y }) => [1.1*x, y + 0.03*x, 0.04*x*x]));
    const forces = new Float64Array(p.length);
    const first = admit(solver.evaluate(p, forces));
    assert.deepEqual(admit(solver.energy(p)), first);
    const held = forces.slice();
    const rest = Float64Array.from(mesh.flat.flatMap(({ x, y }) => [x, y, 0]));
    const second = admit(solver.evaluate(rest, forces));
    assert.ok(second.bending === 0 && second.membrane === 0 && forces.every((x) => x === 0));
    assert.ok(!solver.evaluate(p, p).success);
    assert.deepEqual(admit(reader.potential().evaluate(p, forces)), first);
    assert.deepEqual(forces, held);
    let fx: number = 0;
    let fy: number = 0;
    let fz: number = 0;
    let moment: number = 0;
    for (let i: number = 0; i < forces.length; i += 3) {
      fx += forces[i]!;
      fy += forces[i+1]!;
      fz += forces[i+2]!;
      moment += p[i]! * forces[i+1]! - p[i+1]! * forces[i]!;
    }
    assert.ok(Math.hypot(fx, fy, fz) < tolerance && Math.abs(moment) < tolerance);
  });

  it("resolves warp, weft and bias reactions after rotation, diagonal flips and spatial refinement", () => {
    // 10% extension gives Green strain 0.105. At 45 degrees each yarn
    // receives half that strain and the engineering shear has magnitude 0.105.
    for (const n of [1, 4, 16])
      for (const flip of [false, true])
        for (const [grain, modulus] of [
          [warp, 800], [{ x: 0, y: 1 }, 400], [{ x: 1, y: 1 }, 350],
        ] as const) {
          const mesh = strip(n, flip);
          const reader = admit(Fabric.prepare(mesh, patch(grain), woven));
          const held = admit(reader.measure(mesh.flat.map(({ x, y }) =>
            ({ x: -y, y: 1.1 * x, z: 2 })), new Array<IAutoMovieVector3>(2 * n).fill(normal)));
          assert.ok(nclose(reader.mass, 0.05, tolerance));
          assert.ok(nclose(held.membrane, 0.25 * modulus * 0.105 ** 2 / 2, tolerance));
          assert.ok(nclose(held.reactions[2 * n]!.y + held.reactions[2 * n + 1]!.y,
            0.25 * modulus * 0.105 * 1.1, tolerance));
          assert.ok(nclose(held.reactions.reduce((sum, r) => sum + r.y, 0), 0, tolerance));
          for (const m of held.metrics) assert.ok(nclose(m.areaRatio, 1.1, tolerance));
        }
  });

  it("measures simple shear and compares two fabrics under the same traction", () => {
    const mesh = strip(4, false);
    for (const material of [woven, knit]) {
      const reader = admit(Fabric.prepare(mesh, patch(warp), material));
      const held = admit(reader.measure(mesh.flat.map(({ x, y }) =>
        ({ x: x + y / 5, y, z: 0 })), new Array<IAutoMovieVector3>(8).fill(normal)));
      assert.ok(nclose(held.metrics[0]!.shear, Math.atan(0.2), tolerance));
      assert.ok(nclose(held.metrics[0]!.areaRatio, 1, tolerance));
      // Simple shear by 0.2 gives transverse Green strain 0.02.
      // The work and top-edge traction include this yarn extension.
      const top: number = held.reactions.reduce((sum, r, i) => sum + (i % 2 ? r.x : 0), 0);
      assert.ok(nclose(held.membrane, material === woven ? 0.27 : 0.027, tolerance));
      assert.ok(nclose(top, material === woven ? 11.6 : 1.16, tolerance));
      const response = admit(reader.step({ mode: "warp", strain: 0, load: 8, duration: 100, tolerance }));
      assert.ok(nclose(response.strain, material === woven ? 0.01 : 0.1, tolerance));
      // A 10 cm horizontal cantilever, 0.2 kg/m² under 1 m/s².
      assert.ok(nclose(admit(reader.cantilever(0.1, 1)), material === woven ? 0.000125 : 0.00125, tolerance));
    }
  });

  it("flags transverse curvature that no number of longitudinal subdivisions can observe", () => {
    for (const n of [16, 64]) {
      const mesh = strip(n, false);
      const reader = admit(Fabric.prepare(mesh, patch(warp), woven));
      // With samples only at y=0 and y=1/4, the bowed section y(1/4-y)
      // and the flat section agree at every vertex.
      const held = admit(reader.measure(mesh.flat.map(({ x, y }) =>
        ({ x, y, z: y * (0.25 - y) })), new Array<IAutoMovieVector3>(2 * n).fill(normal)));
      assert.equal(held.bending, 0);
      assert.deepEqual(reader.unresolvedFaces, Array.from({ length: 2 * n }, (_, i) => i));
    }
  });

  it("integrates cylindrical bending over interior strips and differentiates holding loads", () => {
    for (const n of [4, 8, 16])
      for (const flip of [false, true]) {
        const mesh = strip(n, flip);
        const reader = admit(Fabric.prepare(mesh, patch(warp), woven));
        const positions: IAutoMovieVector3[] = [];
        let x: number = 0;
        let z: number = 0;
        for (let i: number = 0; i <= n; ++i) {
          positions.push({ x, y: 0, z }, { x, y: 0.25, z });
          x += Math.cos(i / n) / n;
          z += Math.sin(i / n) / n;
        }
        const normals = new Array<IAutoMovieVector3>(2 * n).fill(normal);
        const held = admit(reader.measure(positions, normals));
        assert.ok(nclose(held.membrane, 0, tolerance));
        // Unit curvature on n-1 strips, omitting one half-cell at each free end.
        assert.ok(nclose(held.bending, 0.0025 * (1 - 1 / n), tolerance));
        function energy(dz: number): number {
          const moved = positions.map((p, i) => i === 0 ? { ...p, z: p.z + dz } : p);
          const result = admit(reader.measure(moved, normals));
          return result.membrane + result.bending;
        }
        // Central differences have O(h²) truncation and O(epsilon/h) roundoff.
        const h: number = 1e-6;
        assert.ok(nclose(held.reactions[0]!.z, (energy(h) - energy(-h)) / (2 * h), 1e-8));
      }
  });

  it("converges to the same cylindrical bending energy across both diagonal directions", () => {
    // A 1 m by 0.25 m swatch on a unit cylinder has one principal
    // curvature of 1/m and one of zero, whichever way the chart is cut.
    const exact: number = 0.5 * woven.bending * 0.25;
    for (const flip of ["forward", "reverse", "alternating"]) {
      let previous: number = Infinity;
      for (const n of [4, 8, 16]) {
        const flat: IAutoMovieVector2[] = [];
        const indices: number[] = [];
        const stride: number = 4 * n + 1;
        for (let row: number = 0; row <= n; ++row)
          for (let column: number = 0; column < stride; ++column) {
            const i: number = flat.length;
            flat.push({ x: column / (4 * n), y: row / (4 * n) });
            if (row === n || column === stride - 1) continue;
            const j: number = i + stride;
            if (flip === "reverse" || (flip === "alternating" && (row + column) % 2))
              indices.push(i, i + 1, j, j, i + 1, j + 1);
            else indices.push(i, i + 1, j + 1, i, j + 1, j);
          }
        const masses: number[] = new Array<number>(flat.length).fill(0);
        for (const i of indices) masses[i]! += 0.05 / indices.length;
        const reader = admit(Fabric.prepare({
          flat, indices, masses, panels: flat.map(() => "sample"),
          particles: flat.map((_, i: number): number => i), seams: [], rims: [],
        }, patch(warp), woven));
        const positions = flat.map(({ x, y }) => {
          const arc: number = (x + y) * Math.SQRT1_2;
          return { x: Math.sin(arc), y: (y - x) * Math.SQRT1_2, z: 1 - Math.cos(arc) };
        });
        const normals = new Array<IAutoMovieVector3>(indices.length / 3).fill(normal);
        const held = admit(reader.measure(positions, normals));
        const error: number = Math.abs(held.bending / exact - 1);
        assert.deepEqual(reader.averagedFaces, []);
        // The 10n perimeter edges touch different triangles except at
        // two corners on the uniform meshes. Compare the interior and
        // free edge densities separately at the squared cell diagonal.
        const boundary: number = (10 * n - (flip === "alternating" ? 0 : 2)) / (8 * n * n);
        const diameter2: number = 2 / (4 * n) ** 2;
        assert.ok(Math.abs(held.boundaryBending / (exact * boundary) - 1) < diameter2);
        const inside: number = held.bending - held.boundaryBending;
        assert.ok(Math.abs(inside / (exact * (1 - boundary)) - 1) < diameter2);
        assert.ok(error < diameter2, JSON.stringify({ n, flip, error }));
        assert.deepEqual(reader.unresolvedFaces, []);
        for (const angle of [0, Math.PI / 8, 3 * Math.PI / 8, Math.PI / 2, 3 * Math.PI / 4]) {
          const u: number = Math.cos(angle);
          const v: number = Math.sin(angle);
          const cylinder = flat.map(({ x, y }) => {
            const arc: number = u * x + v * y;
            return { x: Math.sin(arc), y: u * y - v * x, z: 1 - Math.cos(arc) };
          });
          const axial = admit(reader.measure(cylinder, normals));
          assert.ok(Math.abs(axial.boundaryBending / (exact * boundary) - 1) < diameter2);
          assert.ok(Math.abs(axial.bending / exact - 1) < diameter2);
        }
        assert.ok(error <= previous + tolerance);
        previous = error;
        // Move an interior point off the cylindrical surface. The
        // derivative must include every neighbouring triangle's moment.
        const point: number = (n / 2) * stride + n * 2;
        function total(dz: number): number {
          const moved = positions.map((p, i) => i === point ? { ...p, z: p.z + dz } : p);
          const result = admit(reader.measure(moved, normals));
          return result.membrane + result.bending;
        }
        const h: number = 1e-7;
        assert.ok(nclose(held.reactions[point]!.z, (total(h) - total(-h)) / (2 * h), 1e-8));
      }
    }
  });

  it("keeps a resolved fold on a cocircular six-point patch and reports the singular face", () => {
    const flat: IAutoMovieVector2[] = Array.from({ length: 6 }, (_, i: number) => ({
      x: 0.5 + 0.1 * Math.cos(i * Math.PI / 3), y: 0.125 + 0.1 * Math.sin(i * Math.PI / 3),
    }));
    const indices: number[] = [0, 2, 4, 0, 1, 2, 2, 3, 4, 4, 5, 0];
    const reader = admit(Fabric.prepare({
      flat, indices, masses: flat.map(() => woven.density * Math.sqrt(3) * 0.01 / 4),
      panels: flat.map(() => "sample"), particles: flat.map((_, i: number): number => i),
      seams: [], rims: [],
    }, patch(warp), woven));
    assert.deepEqual(reader.averagedFaces, [0]);
    const normals = new Array<IAutoMovieVector3>(4).fill(normal);
    const rest = admit(reader.measure(flat.map(({ x, y }) => ({ x, y, z: 0 })), normals));
    assert.ok(nclose(rest.bending, 0, tolerance));
    const held = admit(reader.measure(flat.map(({ x, y }) => ({ x, y, z: 0.1 * (x - 0.5) ** 2 })), normals));
    assert.ok(held.bending > held.boundaryBending && held.boundaryBending > 0);
    assert.ok(nclose(held.reactions.reduce((sum, r) => sum + r.z, 0), 0, tolerance));
    // Perturb one outer vertex. No new observation resolves the missing
    // quadratic mode reliably when the six points still almost share a circle.
    for (const delta of [1e-3, 1e-6]) {
      const moved = flat.map((p, i) => i !== 1 ? p : {
        x: p.x + delta * (p.x - 0.5), y: p.y + delta * (p.y - 0.125),
      });
      const near = admit(Fabric.prepare({
        flat: moved, indices, masses: flat.map(() => woven.density * Math.sqrt(3) * 0.01 / 4),
        panels: flat.map(() => "sample"), particles: flat.map((_, i: number): number => i),
        seams: [], rims: [],
      }, patch(warp), woven));
      const cylinder = admit(near.measure(moved.map(({ x, y }) =>
        ({ x: Math.sin(x - 0.5), y, z: 1 - Math.cos(x - 0.5) })), normals));
      assert.deepEqual(near.averagedFaces, [0]);
      // For unit cylindrical curvature the averaged operator on this
      // inscribed patch can only resolve the trace-free part. Its energy
      // is bounded by the complete isotropic energy on the central face.
      const central: number = cylinder.bending - cylinder.boundaryBending;
      assert.ok(central > 0 && central < woven.bending * 0.01 * 3 * Math.sqrt(3) / 8);
    }
  });

  it("bends an averaged face by the mid-edge shell of libshell", () => {
    // evouga/libshell 6072d9e4 (MPL-2.0, read for the method),
    // MidedgeAngleThetaFormulation and StVKMaterial::bendingEnergy, with
    // the extra edge variables at their initial zero: each entry is the
    // altitude times the fold angle, and the edge basis carries
    // [II0+II1, II0; II0, II0+II2].
    const flat: IAutoMovieVector2[] = Array.from({ length: 6 }, (_, i: number) => ({
      x: 0.5 + 0.1 * Math.cos(i * Math.PI / 3 + 0.2), y: 0.125 + 0.1 * Math.sin(i * Math.PI / 3 + 0.2),
    }));
    const reader = admit(Fabric.prepare({
      flat, indices: [0, 2, 4, 0, 1, 2, 2, 3, 4, 4, 5, 0],
      masses: flat.map(() => woven.density * Math.sqrt(3) * 0.01 / 4),
      panels: flat.map(() => "sample"), particles: flat.map((_, i: number): number => i),
      seams: [], rims: [],
    }, patch(warp), woven));
    assert.deepEqual(reader.averagedFaces, [0]);
    type Triple = [number, number, number];
    const minus = (a: Triple, b: Triple): Triple => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
    const dot = (a: Triple, b: Triple): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    const cross = (a: Triple, b: Triple): Triple =>
      [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const norm = (a: Triple): number => Math.sqrt(dot(a, a));
    function source(points: readonly Triple[], altitudes: readonly Triple[]): number {
      const face: Triple[] = [points[0]!, points[2]!, points[4]!];
      const entries: number[] = [];
      // The flap opposite each corner of the central face.
      for (const [i, opposite] of [points[3]!, points[5]!, points[1]!].entries()) {
        const a: Triple = face[(i + 1) % 3]!;
        const b: Triple = face[(i + 2) % 3]!;
        const axis: Triple = minus(b, a);
        const n0: Triple = cross(minus(a, face[i]!), minus(b, face[i]!));
        const n1: Triple = cross(minus(b, opposite), minus(a, opposite));
        const theta: number = 2 * Math.atan2(dot(cross(n0, n1), axis) / norm(axis),
          dot(n0, n1) + norm(n0) * norm(n1));
        const [c, d, e]: Triple[] = [altitudes[0]!, altitudes[2]!, altitudes[4]!];
        const corner: Triple = [c!, d!, e!][i]!;
        const p: Triple = [c!, d!, e!][(i + 1) % 3]!;
        const q: Triple = [c!, d!, e!][(i + 2) % 3]!;
        entries.push(theta * norm(cross(minus(p, corner), minus(q, corner))) / norm(minus(q, p)));
      }
      const [x, y, z] = entries as Triple;
      const u: IAutoMovieVector2 = { x: flat[2]!.x - flat[0]!.x, y: flat[2]!.y - flat[0]!.y };
      const v: IAutoMovieVector2 = { x: flat[4]!.x - flat[0]!.x, y: flat[4]!.y - flat[0]!.y };
      const [uu, uv, vv] = [u.x ** 2 + u.y ** 2, u.x * v.x + u.y * v.y, v.x ** 2 + v.y ** 2];
      const det: number = uu * vv - uv * uv;
      const form: readonly (readonly [number, number])[] = [[x + y, x], [x, x + z]];
      const inverse: readonly (readonly [number, number])[] = [[vv / det, -uv / det], [-uv / det, uu / det]];
      let trace: number = 0;
      for (const i of [0, 1] as const)
        for (const j of [0, 1] as const) {
          let m: number = 0;
          let n: number = 0;
          for (const k of [0, 1] as const) {
            m += inverse[i]![k] * form[k]![j];
            n += inverse[j]![k] * form[k]![i];
          }
          trace += m * n;
        }
      return woven.bending / 2 * Math.sqrt(det) / 2 * trace;
    }
    const normals = new Array<IAutoMovieVector3>(4).fill(normal);
    for (const stretch of [1, 1.08]) {
      const bent: Triple[] = flat.map(({ x, y }) =>
        [stretch * x, y, 0.4 * (x - 0.5) ** 2 + 0.3 * (x - 0.5) * (y - 0.125)]);
      const held = admit(reader.measure(bent.map(([x, y, z]) => ({ x, y, z })), normals));
      const central: number = held.bending - held.boundaryBending;
      assert.ok(central > 0);
      assert.ok(nclose(source(bent, flat.map(({ x, y }): Triple => [x, y, 0])) / central, 1, tolerance));
      // The source takes the altitude on the current face. Within the
      // admitted 8% extension that changes each entry by at most 8%,
      // beyond the small slope of the bent face itself.
      const ratio: number = source(bent, bent) / central;
      assert.ok(ratio >= 1 && ratio <= 1.01 * stretch ** 2, JSON.stringify({ stretch, ratio }));
    }
  });

  it("matches a time constant of unloaded recovery and refuses unresolved residuals", () => {
    const reader = admit(Fabric.prepare(strip(1, false), patch(warp), woven));
    for (const steps of [1, 8, 64]) {
      let strain: number = 0.1;
      for (let i: number = 0; i < steps; ++i)
        strain = admit(reader.step({ strain, duration: 0.5 / steps, mode: "weft", load: 0, tolerance })).strain;
      assert.ok(nclose(strain, 0.1 / Math.E, tolerance));
    }
    const failed = reader.step({ strain: 0.1, duration: 1e-18, mode: "warp", load: 1e-15, tolerance: 1e-20 });
    assert.ok(!failed.success);
    assert.ok(Number(failed.errors[0]!.value) > 1e-20);
  });

  it("refuses singular and reversed charts, inverted placement and invalid material", () => {
    const mesh = strip(1, false);
    const pattern = patch(warp);
    for (const indices of [[0, 0, 1], [0, 1, 2]])
      assert.ok(!Fabric.prepare({ ...mesh, indices }, pattern, woven).success);
    assert.ok(!Fabric.prepare({ ...mesh, flat: mesh.flat.map(({ x }) => ({ x, y: 0 })) }, pattern, woven).success);
    const bad = Fabric.prepare(mesh, pattern, { ...woven, warp: Infinity, thickness: NaN, damping: -1 });
    assert.ok(!bad.success);
    assert.deepEqual(bad.errors.map((e) => e.path), ["fabric.thickness", "fabric.warp", "fabric.damping"]);
    const reader = admit(Fabric.prepare(mesh, pattern, woven));
    const reversed = reader.measure(mesh.flat.map(({ x, y }) => ({ x, y: -y, z: 0 })), [normal, normal]);
    assert.ok(!reversed.success);
    assert.deepEqual(reversed.errors.map((e) => e.path), ["faces[0]", "faces[1]"]);
  });
});

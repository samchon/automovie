import { nclose } from "@automovie/config";
import { AutoMovieCoreGarmentFabric, AutoMovieCoreGarmentSeams, AutoMovieCoreMath, AutoMovieCoreVector3 as v } from "@automovie/core";
import type {
  AutoMovieHumanSide, IAutoMovieGarmentRim, IAutoMovieGarmentTopology, IAutoMovieVector3 as Vector,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { AutoMovieArchetypeTrousers as Trousers } from "../../garment/AutoMovieArchetypeTrousers";

const leg: Trousers.ILeg = { thigh: 0.5, ease: 0.08, inseam: 0.72, knee: 0.34 };
const cut: Trousers.IParams = {
  waist: 0.76, seat: 0.92, seatEase: 0.04, rise: 0.32, depth: 0.17, band: 0.035,
  frontShare: 0.36, left: leg, right: leg, segments: 12,
};
const waist: Vector = { x: 0.3, y: 1.1, z: -0.15 };
const down: Trousers.IBend = { thigh: 0, shin: 0, offset: 0.102 };
const seated: Trousers.IBend = { ...down, thigh: 90 };
const poses: Trousers.IPose[] = [
  { waist, left: down, right: down },
  { waist, left: seated, right: seated },
  { waist, left: { ...down, thigh: 45 }, right: down },
];

function point(values: Float64Array, i: number): Vector {
  return { x: values[3 * i]!, y: values[3 * i + 1]!, z: values[3 * i + 2]! };
}

function ring(mesh: IAutoMovieGarmentTopology, positions: Float64Array, name: string): Vector[] {
  const rim: IAutoMovieGarmentRim = mesh.rims.find((r) => r.names.every((s: string): boolean => s === name))!;
  return rim.particles.map((id: number): Vector => point(positions, id));
}

/** Intersect actual triangles with a plane half way along the upper leg. */
function clearance(
  mesh: IAutoMovieGarmentTopology, positions: Float64Array, side: AutoMovieHumanSide,
  axis: Vector, centre: Vector,
): number {
  let gap: number = Infinity;
  for (let i: number = 0; i < mesh.indices.length; i += 3) {
    const ids: number[] = mesh.indices.slice(i, i + 3);
    if (!mesh.panels[ids[0]!]!.startsWith(side) || ids.some((id: number): boolean => mesh.flat[id]!.y > 0)) continue;
    const corners: Vector[] = ids.map((id: number): Vector => point(positions, mesh.particles[id]!));
    const hits: Vector[] = [];
    for (const [j, a] of corners.entries()) {
      const b: Vector = corners[(j + 1) % 3]!;
      const from: number = v.dot(v.subtract(a, centre), axis);
      const to: number = v.dot(v.subtract(b, centre), axis);
      if (from * to < 0) hits.push(v.prepareLerp(a, b)(from / (from - to)));
    }
    if (hits.length === 2) gap = Math.min(gap, AutoMovieCoreMath.preparePointSegmentDistance(hits[0]!, hits[1]!)(centre));
  }
  return gap;
}

describe("supported shorts and trousers", () => {
  it("preserves the flat mass, physical edge incidence and all three boundaries under retessellation", () => {
    for (const segments of [8, 17]) {
      const result: ReturnType<typeof Trousers.prepare> = Trousers.prepare({ ...cut, density: 0.21, segments });
      assert.ok(result.success);
      const { topology, pattern } = result.value;
      const material: ReturnType<typeof AutoMovieCoreGarmentFabric.prepare> =
        AutoMovieCoreGarmentFabric.prepare(topology, pattern, {
          id: "sample", density: 0.21, warp: 100, weft: 80, shear: 15,
          bending: 0.001, damping: 0.01, thickness: 0.001,
        });
      assert.ok(material.success);
      assert.ok(nclose(material.value.mass, topology.masses.reduce((a, b) => a + b, 0), 1e-12));
      const boundary: Set<string> = new Set();
      for (let i: number = 0; i < topology.indices.length; i += 3) {
        const ids: number[] = topology.indices.slice(i, i + 3).map((id: number): number => topology.particles[id]!);
        for (const [j, a] of ids.entries()) {
          const b: number = ids[(j + 1) % 3]!;
          if (!boundary.delete(b + ":" + a)) boundary.add(a + ":" + b);
        }
      }
      for (const rim of topology.rims)
        for (const [j, id] of rim.particles.entries())
          assert.ok(boundary.delete(id + ":" + rim.particles[(j + 1) % rim.particles.length]!));
      assert.equal(boundary.size, 0);
    }
  });

  for (const length of [0.21, 0.72]) for (const asymmetric of [false, true])
    it(`measures both leg openings and the underside for ${length} m, asymmetric=${asymmetric}`, () => {
      const left: Trousers.ILeg = { ...leg, inseam: length };
      const right: Trousers.ILeg = asymmetric ? { ...left, thigh: 0.47, inseam: length - 0.02 } : left;
      const params: Trousers.IParams = { ...cut, left, right };
      const prepared: ReturnType<typeof Trousers.prepare> = Trousers.prepare(params);
      assert.ok(prepared.success, JSON.stringify(prepared.success ? [] : prepared.errors));
      const { topology: mesh, fit } = prepared.value;
      assert.equal(mesh.rims.length, 3);
      for (const seam of mesh.seams)
        for (const [i, a] of seam.a.entries()) {
          assert.ok(Number.isInteger(mesh.particles[a]));
          assert.equal(mesh.particles[a], mesh.particles[seam.b[i]!]!);
        }
      for (const pose of poses) {
        const placed: ReturnType<typeof fit> = fit(pose);
        assert.ok(placed.success);
        const { positions } = placed.value;
        const band: Vector[] = ring(mesh, positions, "waist");
        for (const at of band) {
          assert.ok(nclose(at.y, waist.y, 1e-12));
          assert.ok(nclose(v.distance(at, waist) * 2 * Math.PI, 0.76, 1e-12));
        }
        const fork: number = mesh.particles[mesh.seams.find((s) => s.id === "left.inseam")!.a[0]!]!;
        assert.ok(nclose(waist.y - point(positions, fork).y, 0.32, 1e-12));
        for (const side of ["left", "right"] as const) {
          const cuff: Vector[] = ring(mesh, positions, side + ".cuff");
          const centre: Vector = v.mean(cuff);
          const axis: Vector = pose[side].thigh === 90 ? { x: 0, y: 0, z: 1 } :
            pose[side].thigh === 0 ? { x: 0, y: -1, z: 0 } : { x: 0, y: -Math.SQRT1_2, z: Math.SQRT1_2 };
          const top: Vector = { x: waist.x + (side === "left" ? 0.102 : -0.102), y: 0.78, z: waist.z };
          const upper: number = Math.min(params[side].inseam, 0.34);
          const expected: Vector = v.addScaled(top, axis, upper);
          assert.ok(nclose(centre.x, top.x, 1e-12));
          assert.ok(nclose(centre.y, expected.y - (params[side].inseam - upper), 1e-12));
          assert.ok(nclose(centre.z, expected.z, 1e-12));
          const radius: number = clearance(mesh, positions, side, axis, v.addScaled(top, axis, upper / 2));
          assert.ok(Number.isFinite(radius) && radius * 2 * Math.PI > params[side].thigh, String(radius));
        }
      }
    });

  it("keeps the horizontal material tangent on both rises as the fork is refined", () => {
    for (const segments of [8, 16, 32]) {
      const bound = Trousers.prepare({ ...cut, segments });
      assert.ok(bound.success);
      const { topology, fit } = bound.value;
      const placed = fit({ waist, left: seated, right: down });
      assert.ok(placed.success);
      for (const id of ["FrontRise", "BackRise"]) {
        const rise = topology.seams.find((s) => s.id === id)!;
        const [a, b] = [...rise.a].sort((i, j) => topology.flat[i]!.y - topology.flat[j]!.y);
        const fork = topology.flat[a!]!;
        const next = topology.flat[b!]!;
        const p = point(placed.value.positions, topology.particles[a!]!);
        const q = point(placed.value.positions, topology.particles[b!]!);
        // The material distance tends to zero as 1/n, the height as 1/n².
        // The depth must follow the horizontal tape to first order.
        assert.ok(Math.abs(Math.abs(q.z - p.z) - Math.abs(next.x - fork.x)) <= next.y - fork.y);
      }
    }
  });

  it("poses the same sewn rise when unequal legs exchange sides", () => {
    const right: Trousers.ILeg = { ...leg, thigh: 0.47, inseam: 0.7 };
    const a = Trousers.prepare({ ...cut, right });
    const b = Trousers.prepare({ ...cut, left: right });
    assert.ok(a.success && b.success);
    const x = a.value.fit({ waist, left: seated, right: down });
    const y = b.value.fit({ waist, left: down, right: seated });
    assert.ok(x.success && y.success);
    const u = a.value.topology;
    const reverse = b.value.topology;
    const mirror = new Map<string, number>();
    for (const [i, p] of reverse.flat.entries())
      mirror.set(`${reverse.panels[i]},${-p.x},${p.y}`, reverse.particles[i]!);
    for (const [i, p] of u.flat.entries()) {
      const name = u.panels[i]!.replace(/^(left|right)/, (s) => s === "left" ? "right" : "left");
      const other = mirror.get(`${name},${p.x},${p.y}`);
      assert.notEqual(other, undefined);
      const actual = point(x.value.positions, u.particles[i]!);
      const reflected = point(y.value.positions, other!);
      assert.ok(nclose(actual.x + reflected.x, 2 * waist.x, 1e-12));
      assert.ok(nclose(actual.y, reflected.y, 1e-12));
      assert.ok(nclose(actual.z, reflected.z, 1e-12));
    }
  });

  it("grades the rise without shortening either inseam", () => {
    const a: ReturnType<typeof Trousers.prepare> = Trousers.prepare(cut);
    const b: ReturnType<typeof Trousers.prepare> = Trousers.prepare({ ...cut, rise: 0.36 });
    assert.ok(a.success && b.success);
    const x: ReturnType<typeof a.value.fit> = a.value.fit(poses[0]!);
    const y: ReturnType<typeof b.value.fit> = b.value.fit(poses[0]!);
    assert.ok(x.success && y.success);
    for (const side of ["left", "right"] as const)
      assert.ok(nclose(x.value[side].y - y.value[side].y, 0.04, 1e-12));
  });

  it("refuses impossible seat ease, crossed inseams and exchanged leg axes", () => {
    const invalid: ReturnType<typeof Trousers.prepare> = Trousers.prepare({ ...cut, seatEase: -0.01, band: 0.2 });
    assert.ok(!invalid.success);
    assert.deepEqual(invalid.errors.map((e) => e.path), ["seatEase", "depth"]);
    const prepared: ReturnType<typeof Trousers.prepare> = Trousers.prepare(cut);
    assert.ok(prepared.success);
    const { pattern, seams, fit } = prepared.value;
    const crossed: ReturnType<typeof AutoMovieCoreGarmentSeams.compile> = AutoMovieCoreGarmentSeams.compile(
      pattern, seams.map((s) => s.id.endsWith("inseam") ? { ...s, b: s.b.map((b) => ({
        ...b, panel: b.panel === "leftBack" ? "rightBack" : "leftBack",
      })) } : s),
    );
    assert.ok(!crossed.success);
    assert.ok(!fit({ ...poses[0]!, left: { ...down, offset: -0.102 } }).success);
  });
});

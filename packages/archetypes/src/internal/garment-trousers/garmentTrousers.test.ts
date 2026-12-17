import { nclose } from "@automovie/config";
import {
  AutoMovieCoreGarmentContact, AutoMovieCoreGarmentCoverage, AutoMovieCoreGarmentFabric, AutoMovieCoreGarmentSeams,
  AutoMovieCoreGarmentWearer, AutoMovieCoreMath, AutoMovieCorePlanarHull, AutoMovieCoreVector3 as v,
} from "@automovie/core";
import type {
  AutoMovieHumanSide, IAutoMovieGarmentPattern, IAutoMovieGarmentRim, IAutoMovieGarmentTopology,
  IAutoMovieGarmentWearer, IAutoMovieVector3 as Vector,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { AutoMovieArchetypePattern } from "../../garment/AutoMovieArchetypePattern";
import { AutoMovieArchetypeTrousers as Trousers } from "../../garment/AutoMovieArchetypeTrousers";

function even(value: number): Trousers.IQuarters {
  return { frontLeft: value, frontRight: value, backLeft: value, backRight: value };
}
const leg: Trousers.ILeg = { thigh: 0.5, ease: 0.04, knee: 0.34, kneeGirth: 0.38, hem: 0.4, passage: 0.33, inseam: 0.72 };
const cut: Trousers.IParams = {
  waist: even(0.19), waistEase: even(0), seat: even(0.23), seatEase: even(0.01),
  crotch: { front: 0.335, back: 0.355 }, crotchEase: { front: 0, back: 0.01 }, centre: { front: 0.01, back: 0.03 },
  rise: 0.32, depth: 0.17, band: 0.035, left: leg, right: leg, segments: 12, levels: [],
  darts: [
    { quarter: "backLeft", intake: 0.02, depth: 0.1, centre: 0.08 },
    { quarter: "backRight", intake: 0.02, depth: 0.1, centre: 0.08 },
  ],
  allowance: { seam: 0.01, waist: 0.01, hem: 0.03 },
};
/** The open run of any dart in this quarter at a drop below the waist. */
function open(params: Trousers.IParams, quarter: keyof Trousers.IQuarters, drop: number): number {
  const dart = params.darts.find((d) => d.quarter === quarter);
  return dart && drop < dart.depth ? dart.intake * (1 - drop / dart.depth) : 0;
}
/** A section between the waist and the seat, fuller in front than a straight line gives. */
const abdomen: Trousers.ILevel = {
  drop: 0.09,
  arcs: { frontLeft: 0.215, frontRight: 0.22, backLeft: 0.225, backRight: 0.22 },
  ease: { frontLeft: 0.005, frontRight: 0.005, backLeft: 0, backRight: 0.002 },
};
/** A body whose quarters differ front to back and left to right, with the same totals. */
const uneven: Trousers.IParams = {
  ...cut,
  waist: { frontLeft: 0.17, frontRight: 0.18, backLeft: 0.21, backRight: 0.2 },
  seat: { frontLeft: 0.21, frontRight: 0.22, backLeft: 0.25, backRight: 0.24 },
  seatEase: { frontLeft: 0.012, frontRight: 0.01, backLeft: 0.008, backRight: 0.01 },
  levels: [abdomen],
};

function length(points: readonly { x: number; y: number }[]): number {
  let total: number = 0;
  for (let i: number = 1; i < points.length; ++i)
    total += Math.hypot(points[i]!.x - points[i - 1]!.x, points[i]!.y - points[i - 1]!.y);
  return total;
}

function edge(pattern: IAutoMovieGarmentPattern, panel: string, id: string): readonly { x: number; y: number }[] {
  return pattern.panels.find((p) => p.id === panel)!.edges.find((e) => e.id === id)!.points;
}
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
      // The triangles carry the open cloth, and each closed dart's folded
      // wedge loads its sewn leg. Together they are the drafted area.
      const laid = AutoMovieArchetypePattern.validate(pattern);
      assert.ok(laid.success);
      const gross: number = laid.value.cuts.reduce((sum, cut) => sum + cut.grossArea, 0);
      const total: number = topology.masses.reduce((a, b) => a + b, 0);
      assert.ok(nclose(total, 0.21 * gross, 1e-12));
      assert.ok(material.value.mass < total);
      const legs = topology.seams.filter((s) => s.id.endsWith(".dart"));
      assert.deepEqual(legs.map((s) => s.id), ["leftBack.dart", "rightBack.dart"]);
      for (const { a, b } of legs) {
        // The waistband mouth and every leg copy above the apex are one particle.
        assert.ok(a.length >= 2);
        assert.deepEqual(a.map((i) => topology.particles[i]), b.map((i) => topology.particles[i]));
        for (const [i, draw] of a.entries()) assert.notDeepEqual(topology.flat[draw], topology.flat[b[i]!]);
      }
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
      // Shorts end above the knee, so their opening must clear the thigh.
      const left: Trousers.ILeg = { ...leg, inseam: length, hem: length < leg.knee ? 0.56 : leg.hem };
      const right: Trousers.ILeg = asymmetric ? { ...left, thigh: 0.47, inseam: length - 0.02 } : left;
      const params: Trousers.IParams = { ...(asymmetric ? uneven : cut), left, right };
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
          // The synthetic leg narrows linearly from the thigh to the knee.
          // Half way down the upper section its skin must stay enclosed.
          const fraction: number = upper / 2 / params[side].knee;
          const skin: number = params[side].thigh + (params[side].kneeGirth - params[side].thigh) * fraction;
          const radius: number = clearance(mesh, positions, side, axis, v.addScaled(top, axis, upper / 2));
          assert.ok(Number.isFinite(radius) && radius * 2 * Math.PI > skin, String(radius));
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
    // A longer body rise lengthens both crotch arcs by the same drop.
    const b: ReturnType<typeof Trousers.prepare> = Trousers.prepare({
      ...cut, rise: 0.36, crotch: { front: cut.crotch.front + 0.04, back: cut.crotch.back + 0.04 },
    });
    assert.ok(a.success && b.success);
    const x: ReturnType<typeof a.value.fit> = a.value.fit(poses[0]!);
    const y: ReturnType<typeof b.value.fit> = b.value.fit(poses[0]!);
    assert.ok(x.success && y.success);
    for (const side of ["left", "right"] as const)
      assert.ok(nclose(x.value[side].y - y.value[side].y, 0.04, 1e-12));
  });

  for (const params of [cut, uneven])
    it(`drafts every quarter from its own arcs, uneven=${params === uneven}`, () => {
      const drafted = Trousers.draft(params);
      assert.ok(drafted.success, JSON.stringify(drafted.success ? [] : drafted.errors));
      const { pattern } = drafted.value;
      const quarters = { leftFront: "frontLeft", rightFront: "frontRight", leftBack: "backLeft", rightBack: "backRight" } as const;
      const bottom: number = params.rise - params.depth;
      for (const [panel, q] of Object.entries(quarters)) {
        // The seat width at the quadrant boundary is the finished arc.
        const seat = edge(pattern, panel, "outseam").find((p) => p.y === bottom)!;
        assert.ok(nclose(Math.abs(seat.x), params.seat[q] + params.seatEase[q], 1e-15));
        const face = panel.endsWith("Front") ? "front" : "back";
        assert.ok(nclose(length(edge(pattern, panel, "rise")), params.crotch[face] + params.crotchEase[face], 1e-12));
      }
      for (const side of ["left", "right"] as const) {
        const front: string = side + "Front";
        const back: string = side + "Back";
        const f = side === "left" ? "frontLeft" : "frontRight";
        const b = side === "left" ? "backLeft" : "backRight";
        // Moving the side seam at the waist keeps the side's sewn waist,
        // and each closed dart takes its intake.
        assert.ok(nclose(length(edge(pattern, front, "waistband")) + length(edge(pattern, back, "waistband")) -
          open(params, f, 0) - open(params, b, 0),
          params.waist[f] + params.waistEase[f] + params.waist[b] + params.waistEase[b], 1e-12));
        for (const id of ["outseam", "inseam"])
          assert.ok(nclose(length(edge(pattern, front, id)), length(edge(pattern, back, id)), 1e-12), id);
        const above = (panel: string, y: number): number =>
          length(edge(pattern, panel, "outseam").filter((p) => p.y >= y));
        for (const level of params.levels) {
          const y: number = params.rise - level.drop;
          // Each level keeps its finished arcs on this side, and both
          // outseams reach it after the same run from the waist.
          const across = (panel: string): number => Math.abs(
            edge(pattern, panel, "outseam").find((p) => p.y === y)!.x - edge(pattern, panel, "rise").find((p) => p.y === y)!.x);
          assert.ok(nclose(across(front) + across(back) - open(params, f, level.drop) - open(params, b, level.drop),
            level.arcs[f] + level.ease[f] + level.arcs[b] + level.ease[b], 1e-12));
          assert.ok(nclose(above(front, y), above(back, y), 1e-12));
        }
        const leg: Trousers.ILeg = params[side];
        const width = (panel: string, y: number): number => Math.abs(
          edge(pattern, panel, "outseam").find((p) => p.y === y)!.x - edge(pattern, panel, "inseam").find((p) => p.y === y)!.x);
        assert.ok(nclose(width(front, -leg.knee) + width(back, -leg.knee), leg.kneeGirth + leg.ease, 1e-12));
        assert.ok(nclose(length(edge(pattern, front, "hem")) + length(edge(pattern, back, "hem")), leg.hem, 1e-12));
      }
      // Allowances widen every cut loop beyond its stitch line.
      const laid = AutoMovieArchetypePattern.validate(pattern);
      assert.ok(laid.success);
      for (const piece of laid.value.cuts) assert.ok(piece.cutArea > piece.grossArea, piece.id);
    });

  it("keeps the opposite side and its centre seams when one quarter changes", () => {
    const a = Trousers.draft(uneven);
    const b = Trousers.draft({ ...uneven, waist: { ...uneven.waist, frontLeft: 0.165 } });
    assert.ok(a.success && b.success);
    for (const panel of ["rightFront", "rightBack"])
      assert.deepEqual(b.value.pattern.panels.find((p) => p.id === panel), a.value.pattern.panels.find((p) => p.id === panel));
    for (const panel of ["leftFront", "leftBack"])
      assert.deepEqual(edge(b.value.pattern, panel, "rise"), edge(a.value.pattern, panel, "rise"));
    // Equal totals with more front fullness move material between faces.
    const c = Trousers.draft({ ...uneven, seat: { ...uneven.seat, frontLeft: 0.23, backLeft: 0.23 } });
    assert.ok(c.success);
    const seat = (d: typeof c, panel: string): number =>
      Math.abs(edge(d.value!.pattern, panel, "outseam").find((p) => p.y === uneven.rise - uneven.depth)!.x);
    assert.ok(seat(c, "leftFront") > seat(a, "leftFront") && seat(c, "leftBack") < seat(a, "leftBack"));
  });

  it("refuses impossible seat ease, crossed inseams and exchanged leg axes", () => {
    const invalid: ReturnType<typeof Trousers.prepare> = Trousers.prepare({
      ...cut, seatEase: { ...cut.seatEase, backLeft: Number.NaN }, band: 0.2,
    });
    assert.ok(!invalid.success);
    assert.deepEqual(invalid.errors.map((e) => e.path), ["seatEase.backLeft", "depth"]);
    for (const [params, path] of [
      [{ ...cut, crotch: { front: 0.3, back: 0.38 } }, "crotch.front"],
      [{ ...cut, left: { ...leg, thigh: 0.7 } }, "left.thigh"],
      [{ ...cut, right: { ...leg, hem: 0.01 } }, "right.hem"],
      // A 0.34 m opening is narrower than a 0.35 m heel and instep.
      [{ ...cut, left: { ...leg, hem: 0.34, passage: 0.35 } }, "left.hem"],
      [{ ...cut, centre: { front: -0.01, back: 0.03 } }, "centre.front"],
      [{ ...cut, seat: { ...cut.seat, backLeft: 0.7 } }, "waist.frontLeft"],
      [{ ...cut, levels: [{ ...abdomen, drop: cut.depth }] }, "levels[0].drop"],
      [{ ...cut, levels: [abdomen, abdomen] }, "levels[1].drop"],
      [{ ...cut, levels: [{ ...abdomen, ease: { ...abdomen.ease, backRight: -0.3 } }] }, "levels[0].ease.backRight"],
      [{ ...cut, darts: [cut.darts[0]!, cut.darts[0]!] }, "darts[1].quarter"],
      [{ ...cut, darts: [{ ...cut.darts[0]!, depth: cut.depth }] }, "darts[0].depth"],
      // The inner leg would cross the centre seam, or the outer leg the outseam.
      [{ ...cut, darts: [{ ...cut.darts[0]!, centre: 0.005 }] }, "darts[0].centre"],
      [{ ...cut, darts: [{ ...cut.darts[0]!, centre: 0.3 }] }, "darts[0].centre"],
    ] as const) {
      const refused = Trousers.draft(params);
      assert.ok(!refused.success);
      assert.deepEqual(refused.errors.map((e) => e.path), [path]);
    }
    // The same seat that consumes the front waist consumes the front at every level.
    const consumed = Trousers.draft({ ...cut, levels: [abdomen], seat: { ...cut.seat, backLeft: 0.7 } });
    assert.ok(!consumed.success);
    assert.deepEqual(consumed.errors.map((e) => e.path), ["waist.frontLeft", "levels[0].arcs.frontLeft"]);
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

/** Vertices around every ring of the standing wearer. */
const around: number = 48;
/** Perimeter of the wearer's polygonal section through these half axes. */
function perimeter(a: number, front: number, back: number): number {
  let total: number = 0;
  for (let k: number = 0; k < around; ++k) {
    const point = (t: number): [number, number] =>
      [a * Math.cos(t), Math.sin(t) * (Math.sin(t) > 0 ? front : back)];
    const [p, q] = [point(2 * Math.PI * k / around), point(2 * Math.PI * (k + 1) / around)];
    total += Math.hypot(q[0] - p[0], q[1] - p[1]);
  }
  return total;
}
/** Half axes lateral, front and back at drops below the waist, scaled to a skin girth where one is given. */
const trunk: readonly number[][] = ([
  [-0.03, 0.125, 0.095, 0.105, 4 * 0.19], [0, 0.125, 0.095, 0.105, 4 * 0.19],
  [0.17, 0.165, 0.115, 0.14, 4 * 0.23], [0.25, 0.17, 0.03, 0.03, 0],
] as const).map(([drop, a, front, back, girth]) => {
  const scale: number = girth > 0 ? girth / perimeter(a, front, back) : 1;
  return [drop, scale * a, scale * front, scale * back];
});
/** A regular polygon's circumradius for a perimeter. */
const circumradius = (girth: number): number => girth / (2 * around * Math.sin(Math.PI / around));
/** The skin girth at the ankle, below the trousers' hem. */
const ankle: number = 0.24;
/** Leg radii at drops below the waist: the crotch, then the thigh at the fork, the knee and the ankle. */
const limb: readonly number[][] = [
  [0.25, 0.08], [0.32, circumradius(leg.thigh)], [0.66, circumradius(leg.kneeGirth)], [1.04, circumradius(ankle)], [1.06, circumradius(ankle)],
];

/**
 * A standing wearer with the cut's skin girths at the waist, seat, thigh
 * and knee: an elliptic trunk, fuller behind at the seat, whose abdomen
 * and buttocks curve in under the pelvis to meet two round legs at the
 * crotch. Returns the skin and its trunk and thigh faces between the
 * waistband and the seat and between the fork and the knee.
 */
function standing(): { wearer: IAutoMovieGarmentWearer; faces: number[] } {
  const positions: number[] = [];
  const indices: number[] = [];
  const faces: number[] = [];
  const lerp = (table: readonly number[][], drop: number, k: number): number => {
    const j: number = Math.max(1, table.findIndex((row) => row[0]! >= drop));
    const [a, b] = [table[j - 1]!, table[j]!];
    return a[k]! + (b[k]! - a[k]!) * Math.min(1, Math.max(0, (drop - a[0]!) / (b[0]! - a[0]!)));
  };
  function tube(drops: readonly number[], ring: (drop: number, t: number) => [number, number], covered: (drop: number) => boolean): void {
    const base: number = positions.length / 3;
    for (const drop of drops)
      for (let k: number = 0; k < around; ++k) {
        const [x, z] = ring(drop, 2 * Math.PI * k / around);
        positions.push(waist.x + x, waist.y - drop, waist.z + z);
      }
    // Rows descend, so these corners wind outward.
    for (let r: number = 0; r + 1 < drops.length; ++r)
      for (let k: number = 0; k < around; ++k) {
        const a: number = base + r * around + k;
        const b: number = base + r * around + (k + 1) % around;
        if (covered((drops[r]! + drops[r + 1]!) / 2)) faces.push(indices.length / 3, indices.length / 3 + 1);
        indices.push(a, b, a + around, b, b + around, a + around);
      }
  }
  const steps = (from: number, to: number, count: number): number[] =>
    Array.from({ length: count + 1 }, (_, i: number): number => from + (to - from) * i / count);
  tube(steps(-0.03, 0.25, 28), (drop, t) => {
    const s: number = Math.sin(t);
    return [lerp(trunk, drop, 1) * Math.cos(t), s * lerp(trunk, drop, s > 0 ? 2 : 3)];
  }, (drop) => drop > 0.04 && drop < 0.17);
  for (const sign of [1, -1])
    tube(steps(0.25, 1.06, 81), (drop, t) => {
      const r: number = lerp(limb, drop, 1);
      return [sign * 0.09 + r * Math.cos(t), r * Math.sin(t)];
    }, (drop) => drop > 0.36 && drop < 0.64);
  const joint = (sign: number, drop: number): Vector => ({ x: waist.x + sign * 0.09, y: waist.y - drop, z: waist.z });
  return { faces, wearer: { positions, indices, joints: {
    leftUpperLeg: joint(1, 0.09), leftLowerLeg: joint(1, 0.66), leftFoot: joint(1, 1.08),
    rightUpperLeg: joint(-1, 0.09), rightLowerLeg: joint(-1, 0.66), rightFoot: joint(-1, 1.08),
  } } };
}

/**
 * The cut drafted for the standing wearer: its quarter arcs at the waist
 * and the seat, and the taut tape from the waist's centre front or back over
 * the seat to the fork between the legs. The trunk tapers inside that tape
 * below the seat, so the tape runs straight from the seat to the fork.
 */
function drafted(wearer: IAutoMovieGarmentWearer): Trousers.IParams {
  const quarters = (drop: number): Trousers.IQuarters => {
    const cutAt = AutoMovieCoreGarmentWearer.section(wearer, { x: waist.x, y: waist.y - drop, z: waist.z });
    if (!cutAt.success) assert.fail(JSON.stringify(cutAt.errors));
    const { frontLeft, frontRight, backLeft, backRight } = cutAt.value;
    return { frontLeft, frontRight, backLeft, backRight };
  };
  const [top, full] = [trunk[1]!, trunk[2]!];
  const tape = (k: number): number =>
    Math.hypot(full[0]! - top[0]!, full[k]! - top[k]!) + Math.hypot(cut.rise - full[0]!, full[k]!);
  return {
    ...cut, segments: 16, density: woven.density, waist: quarters(0), seat: quarters(cut.depth),
    crotch: { front: tape(2), back: tape(3) }, crotchEase: { front: 0.01, back: 0.01 },
  };
}
/** The woven law the skirt fits drape, at the same synthetic moduli. */
const woven = { id: "woven", density: 0.2, thickness: 0.001, warp: 800, weft: 400, shear: 50, bending: 0.00001, damping: 0 };
/** The skirt fits' settling budget and delivery threshold, with the material gap of half the thickness and more. */
const settling = { standoff: 0.004, clearance: 0.002, stretch: 0.08, speed: 0.005, steps: 900, iterations: 24 };

describe("trousers on a standing wearer", () => {
  it("keeps each sewn row's girth, clears the skin and covers the trunk and thighs", () => {
    const { wearer, faces } = standing();
    const params: Trousers.IParams = drafted(wearer);
    const prepared: ReturnType<typeof Trousers.prepare> = Trousers.prepare(params);
    assert.ok(prepared.success);
    const { topology, wear } = prepared.value;
    const worn: ReturnType<typeof wear> = wear({ wearer, waist, fabric: woven, ...settling });
    if (!worn.success) assert.fail(JSON.stringify(worn.errors));
    const { positions, strain, placed: initial } = worn.value;
    assert.ok(positions.every(Number.isFinite));
    assert.ok(worn.value.speed <= settling.speed && worn.value.steps <= settling.steps);
    assert.ok(strain.principal.value <= 1 + settling.stretch && strain.minimum.value > 0 &&
      strain.shear.value < Math.PI / 2, JSON.stringify(strain));
    const indices: number[] = topology.indices.map((draw: number): number => topology.particles[draw]!);
    // The settled drape starts from a threaded placement clear of the skin and itself.
    for (const start of [initial, positions]) {
      const contact = AutoMovieCoreGarmentContact.check({
        cloth: { start, end: start, indices, deviation: 0 },
        wearer: { start: wearer.positions, end: wearer.positions, indices: wearer.indices, deviation: 0 },
        clearance: settling.clearance, selfClearance: woven.thickness, activation: 0.005, timeTolerance: 1e-3, budget: 64,
      });
      if (!contact.success) assert.fail(JSON.stringify(contact.errors));
      assert.equal(contact.value.first, null);
      assert.equal(contact.value.unresolved, 0);
    }
    // At every controlling level compare the skin girth the wearer gives, the
    // sewn girth the draft gives and the girth of the initially placed row.
    const hull = AutoMovieCorePlanarHull.preparePerimeter("x", "z");
    const minimum: number = 2 * Math.PI * 0.004;
    const total = (q: Trousers.IQuarters): number => q.frontLeft + q.frontRight + q.backLeft + q.backRight;
    const levels: [string, number, number, AutoMovieHumanSide | null, number, number][] = [
      // Name, pattern height, drop, side, skin girth, finished girth.
      ["waist", cut.rise, 0, null, 4 * 0.19, total(params.waist) + total(params.waistEase)],
      ["seat", cut.rise - cut.depth, cut.depth, null, 4 * 0.23, total(params.seat) + total(params.seatEase)],
      ...(["left", "right"] as const).flatMap((side): typeof levels => [
        ["thigh", 0, cut.rise, side, leg.thigh, leg.thigh + leg.ease],
        ["knee", -leg.knee, cut.rise + leg.knee, side, leg.kneeGirth, leg.kneeGirth + leg.ease],
        ["hem", -leg.inseam, cut.rise + leg.inseam, side, ankle, leg.hem],
      ]),
    ];
    for (const [name, height, drop, side, skin, finished] of levels) {
      const sign: number = side === "right" ? -1 : 1;
      const cutAt = AutoMovieCoreGarmentWearer.section(
        side === null ? wearer : { ...wearer, accepts: (i: number): boolean => sign * (wearer.positions[3 * i]! - waist.x) > 0 },
        { x: waist.x + (side === null ? 0 : sign * 0.09), y: waist.y - drop, z: waist.z });
      if (!cutAt.success) assert.fail(JSON.stringify(cutAt.errors));
      const { frontLeft, frontRight, backLeft, backRight } = cutAt.value;
      const measured: number = frontLeft + frontRight + backLeft + backRight;
      assert.ok(nclose(measured, skin, 1e-6), `${name} skin ${measured} vs ${skin}`);
      const panels: string[] = side === null
        ? ["leftFront", "leftBack", "rightFront", "rightBack"] : [side + "Front", side + "Back"];
      let sewn: number = 0;
      const placed: Vector[] = [];
      for (const panel of panels) {
        const xs: number[] = [];
        for (const [draw, f] of topology.flat.entries())
          if (topology.panels[draw] === panel && Math.abs(f.y - height) < 1e-9) {
            xs.push(f.x);
            placed.push(point(initial, topology.particles[draw]!));
          }
        const quarter = ((panel.endsWith("Front") ? "front" : "back") +
          (panel.startsWith("left") ? "Left" : "Right")) as keyof Trousers.IQuarters;
        sewn += Math.max(...xs) - Math.min(...xs) - open(params, quarter, drop);
      }
      // The draft eases every level and the fork keeps at least the thigh's ease.
      if (name === "thigh") assert.ok(sewn >= finished - 1e-12, `${name} sewn ${sewn} vs ${finished}`);
      else assert.ok(nclose(sewn, finished, 1e-9), `${name} sewn ${sewn} vs ${finished}`);
      // A row with less ease than the initial standoff stretches by the
      // difference. The fork flattens between the thighs and only slackens.
      const girth: number = hull(placed);
      const expected: number = Math.max(sewn, measured + minimum);
      if (name === "thigh") assert.ok(girth > measured && girth <= 1.01 * sewn, `${name} placed ${girth}`);
      else assert.ok(Math.abs(girth - expected) <= 0.01 * expected, `${name} placed ${girth} vs ${expected}`);
    }
    // Through the settled drape, every centimetre of the waist-to-seat body
    // and of each leg below the fork still clears its skin section.
    const clearance: number = 2 * Math.PI * settling.clearance;
    const slice = (drop: number, sign: number | null): Vector[] => {
      const level: number = waist.y - drop;
      const crossings: Vector[] = [];
      for (let t: number = 0; t < indices.length; t += 3)
        for (const [i, j] of [[0, 1], [1, 2], [2, 0]] as const) {
          const [a, b] = [point(positions, indices[t + i]!), point(positions, indices[t + j]!)];
          if ((a.y - level) * (b.y - level) >= 0) continue;
          const u: number = (level - a.y) / (b.y - a.y);
          const crossing: Vector = { x: a.x + (b.x - a.x) * u, y: level, z: a.z + (b.z - a.z) * u };
          if (sign === null || sign * (crossing.x - waist.x) > 0) crossings.push(crossing);
        }
      return crossings;
    };
    const sweeps: [number, number, AutoMovieHumanSide | null][] = [
      [0.01, cut.depth, null],
      [cut.rise + 0.01, cut.rise + leg.inseam, "left"],
      [cut.rise + 0.01, cut.rise + leg.inseam, "right"],
    ];
    for (const [from, to, side] of sweeps)
      for (let drop: number = from; drop < to - 1e-9; drop += 0.01) {
        const sign: number | null = side === null ? null : side === "right" ? -1 : 1;
        const cutAt = AutoMovieCoreGarmentWearer.section(
          sign === null ? wearer : { ...wearer, accepts: (i: number): boolean => sign * (wearer.positions[3 * i]! - waist.x) > 0 },
          { x: waist.x + (sign === null ? 0 : sign * 0.09), y: waist.y - drop, z: waist.z });
        if (!cutAt.success) assert.fail(JSON.stringify(cutAt.errors));
        const { frontLeft, frontRight, backLeft, backRight } = cutAt.value;
        const skin: number = frontLeft + frontRight + backLeft + backRight;
        const crossings: Vector[] = slice(drop, sign);
        assert.ok(crossings.length >= 3, `${side ?? "body"} at ${drop} crosses no garment`);
        const girth: number = hull(crossings);
        assert.ok(girth >= skin + clearance, `${side ?? "body"} at ${drop}: garment ${girth} vs skin ${skin}`);
      }
    const coverage = AutoMovieCoreGarmentCoverage.measure({
      wearer, faces, topology, positions, minimum: 0, maximum: 0.1, budget: 64,
    });
    if (!coverage.success) assert.fail(JSON.stringify(coverage.errors));
    assert.equal(coverage.value.first, null);
    assert.equal(coverage.value.uncovered, 0);
  });

  it("refuses a wearer without leg landmarks or larger than the cut", () => {
    const { wearer } = standing();
    const prepared: ReturnType<typeof Trousers.prepare> = Trousers.prepare(drafted(wearer));
    assert.ok(prepared.success);
    const input: Trousers.IWear = { wearer, waist, fabric: woven, ...settling };
    const joints = Object.fromEntries(Object.entries(wearer.joints).filter(([name]) => name !== "leftFoot"));
    const worn = prepared.value.wear({ ...input, wearer: { ...wearer, joints } });
    assert.ok(!worn.success);
    assert.equal(worn.errors[0]!.path, "wearer.joints.leftUpperLeg");
    assert.ok(!prepared.value.wear({ ...input, standoff: -0.001 }).success);
    // A wearer 15% wider and deeper than the one the cut was eased for
    // stretches the seat beyond the threshold.
    const positions: number[] = Array.from(wearer.positions, (value: number, i: number): number =>
      i % 3 === 1 ? value : (i % 3 === 0 ? waist.x : waist.z) + 1.15 * (value - (i % 3 === 0 ? waist.x : waist.z)));
    const tight = prepared.value.wear({
      ...input,
      wearer: { ...wearer, positions, joints: Object.fromEntries(Object.entries(wearer.joints).flatMap(([name, p]) =>
        p ? [[name, { x: waist.x + 1.15 * (p.x - waist.x), y: p.y, z: p.z }]] : [])) },
    });
    assert.ok(!tight.success);
    assert.equal(tight.errors[0]!.path, "stretch");
    // The shared cut's crotch arcs are shorter than this wearer's taut tape.
    const short: ReturnType<typeof Trousers.prepare> = Trousers.prepare({ ...cut, density: woven.density });
    assert.ok(short.success);
    const pulled = short.value.wear(input);
    assert.ok(!pulled.success);
    assert.equal(pulled.errors[0]!.path, "stretch");
  });
});

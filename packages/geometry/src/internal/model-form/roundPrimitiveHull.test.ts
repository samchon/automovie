import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, test } from "vitest";
import type { IAutoMoviePhysicalHullFaces, IAutoMovieVector3 } from "@automovie/interface";

import { buildPhysicalHullFaces } from "../convex-hull/physical-hull/buildPhysicalHullFaces";
import { weldDistance } from "../mesh-topology/weldDistance";
import { solidHullMass } from "../physical-mass-properties/solidHullMass";
import { roundCounts } from "../primitive-meshing/roundCounts";
import { tessellate } from "../primitive-meshing/tessellate";
import { primitiveForm } from "./primitiveForm";
import { roundPrimitiveHull } from "./roundPrimitiveHull";

type RoundShape =
  | { readonly type: "cylinder"; readonly radius: number; readonly height: number }
  | { readonly type: "cone"; readonly radius: number; readonly height: number };

function rawTessellatedPoints(shape: RoundShape): IAutoMovieVector3[] {
  const positions: number[] = tessellate(shape).positions;
  const points: IAutoMovieVector3[] = new Array<IAutoMovieVector3>(
    positions.length / 3,
  );
  for (let j: number = 0; j < points.length; ++j) {
    const i: number = 3 * j;
    points[j] = { x: positions[i]!, y: positions[i + 1]!, z: positions[i + 2]! };
  }
  return points;
}

/**
 * Weld rendering-mesh duplicates (cap rings, repeated cone apexes, and the
 * `2*pi` seam copy) within `weldDistance` so `summarizePhysicalHullFaces`
 * averages each unique geometric corner once.
 */
function referenceHull(shape: RoundShape): IAutoMoviePhysicalHullFaces.IHull {
  const raw: IAutoMovieVector3[] = rawTessellatedPoints(shape);
  const tol: number = weldDistance(Math.max(shape.radius, shape.height / 2));
  const tolSq: number = tol * tol;
  const unique: IAutoMovieVector3[] = [];
  for (let i: number = 0; i < raw.length; ++i) {
    const p: IAutoMovieVector3 = raw[i]!;
    let duplicate: boolean = false;
    for (let k: number = 0; k < unique.length; ++k) {
      const q: IAutoMovieVector3 = unique[k]!;
      const dx: number = p.x - q.x;
      const dy: number = p.y - q.y;
      const dz: number = p.z - q.z;
      if (dx * dx + dy * dy + dz * dz <= tolSq) {
        duplicate = true;
        break;
      }
    }
    if (!duplicate) unique.push(p);
  }
  return buildPhysicalHullFaces(unique);
}

/** Assert full closed-manifold, plane, orientation, support, seam, and mass invariants. */
function assertClosedRoundHull(
  kind: "cylinder" | "cone",
  radius: number,
  height: number,
  sides: number,
): IAutoMoviePhysicalHullFaces.IHull {
  const hull: IAutoMoviePhysicalHullFaces.IHull = roundPrimitiveHull(
    kind,
    radius,
    height,
    sides,
  );
  const halfH: number = height / 2;
  const vertexIds = new Map<IAutoMovieVector3, number>();
  for (let i: number = 0; i < hull.vertices.length; ++i) {
    vertexIds.set(hull.vertices[i]!, i);
  }
  // No coincident seam or duplicate corners.
  for (let i: number = 0; i < hull.vertices.length; ++i) {
    const a: IAutoMovieVector3 = hull.vertices[i]!;
    for (let j: number = i + 1; j < hull.vertices.length; ++j) {
      const b: IAutoMovieVector3 = hull.vertices[j]!;
      const dist: number = Math.sqrt(
        (a.x - b.x) ** 2 + (a.y - b.y) ** 2 + (a.z - b.z) ** 2,
      );
      assert.ok(dist > hull.tolerance, `coincident seam vertices ${i},${j}`);
    }
  }
  const directed = new Map<string, number>();
  const undirected = new Set<string>();
  for (const face of hull.faces) {
    const { normal, offset, loop } = face;
    assert.ok(
      Number.isFinite(normal.x) &&
        Number.isFinite(normal.y) &&
        Number.isFinite(normal.z) &&
        Number.isFinite(offset),
    );
    const norm: number = Math.sqrt(
      normal.x * normal.x + normal.y * normal.y + normal.z * normal.z,
    );
    assert.ok(Math.abs(norm - 1) < 1e-12);
    // Simple loop with positive CCW orientation about outward normal.
    const seenInLoop = new Set<number>();
    const [a, b, c] = loop;
    assert.ok(a && b && c);
    const ux: number = b.x - a.x;
    const uy: number = b.y - a.y;
    const uz: number = b.z - a.z;
    const vx: number = c.x - b.x;
    const vy: number = c.y - b.y;
    const vz: number = c.z - b.z;
    const orient: number =
      (uy * vz - uz * vy) * normal.x +
      (uz * vx - ux * vz) * normal.y +
      (ux * vy - uy * vx) * normal.z;
    assert.ok(orient > 0, `face orientation ${orient}`);
    for (let i: number = 0; i < loop.length; ++i) {
      const v: IAutoMovieVector3 = loop[i]!;
      const next: IAutoMovieVector3 = loop[(i + 1) % loop.length]!;
      const vi: number | undefined = vertexIds.get(v);
      const ni: number | undefined = vertexIds.get(next);
      assert.ok(vi !== undefined && ni !== undefined && vi !== ni);
      assert.equal(seenInLoop.has(vi), false);
      seenInLoop.add(vi);
      const planeErr: number =
        normal.x * v.x + normal.y * v.y + normal.z * v.z - offset;
      assert.ok(Math.abs(planeErr) < 1e-12);
      const dirKey: string = `${vi}->${ni}`;
      directed.set(dirKey, (directed.get(dirKey) ?? 0) + 1);
      undirected.add(vi < ni ? `${vi}|${ni}` : `${ni}|${vi}`);
    }
    for (const v of hull.vertices) {
      const signed: number =
        normal.x * v.x + normal.y * v.y + normal.z * v.z - offset;
      assert.ok(signed <= hull.tolerance);
    }
  }
  for (const [key, count] of directed) {
    assert.equal(count, 1, `duplicate directed edge ${key}`);
    const [u, v] = key.split("->");
    assert.equal(directed.get(`${v}->${u}`), 1, `missing opposite edge ${key}`);
  }
  // Euler characteristic chi = V - E + F = 2.
  assert.equal(hull.vertices.length - undirected.size + hull.faces.length, 2);

  // Radial (+X support = radius at s=0) and axial (±halfH) extents.
  const maxX: number = Math.max(...hull.vertices.map((v) => v.x));
  const maxY: number = Math.max(...hull.vertices.map((v) => v.y));
  const minY: number = Math.min(...hull.vertices.map((v) => v.y));
  assert.ok(Math.abs(maxX - radius) < 1e-12);
  assert.ok(Math.abs(maxY - halfH) < 1e-12);
  assert.ok(Math.abs(minY + halfH) < 1e-12);

  // Analytic faceted polygon area A = n * r^2 * sin(2*pi/n) / 2.
  const baseArea: number =
    0.5 * sides * radius * radius * Math.sin((2 * Math.PI) / sides);
  const mass = solidHullMass(hull);
  assert.ok(mass !== null);
  const expectedVol: number =
    kind === "cylinder" ? baseArea * height : (baseArea * height) / 3;
  assert.ok(Math.abs(mass.volume - expectedVol) < 1e-12);
  const expectedMassY: number = kind === "cylinder" ? 0 : height / 4;
  assert.ok(Math.abs(mass.centerOfMass.y - expectedMassY) < 1e-12);
  if (kind === "cone") {
    const expectedMeanY: number = (halfH * (sides - 1)) / (sides + 1);
    assert.ok(Math.abs(hull.centre.y - expectedMeanY) < 1e-12);
    if (sides > 3) {
      // Cone hull vertex mean differs strictly from solid cone centroid h/4.
      assert.ok(Math.abs(hull.centre.y - mass.centerOfMass.y) > 1e-6);
    }
  }
  return hull;
}

describe("roundPrimitiveHull", () => {
  test("matches tessellated cylinder hull faces, volume, and edge counts", () => {
    const shape = { type: "cylinder" as const, radius: 0.35, height: 1.2 };
    const { sides } = roundCounts(shape);
    const hull = assertClosedRoundHull("cylinder", shape.radius, shape.height, sides);
    const ref = referenceHull(shape);
    const rawPoints = rawTessellatedPoints(shape);
    const rawRef = buildPhysicalHullFaces(rawPoints);
    assert.equal(hull.faces.length, sides + 2);
    assert.equal(hull.faces.length, ref.faces.length);
    assert.equal(hull.faces.length, rawRef.faces.length);
    assert.equal(hull.vertices.length, 2 * sides);
    assert.equal(hull.vertices.length, ref.vertices.length);
    assert.equal(hull.edges?.length, 3 * sides);
    assert.equal(hull.edges?.length, ref.edges?.length);
    assert.ok(Math.abs(hull.centre.x - ref.centre.x) < 1e-12);
    assert.ok(Math.abs(hull.centre.y - ref.centre.y) < 1e-12);
    assert.ok(Math.abs(hull.centre.z - ref.centre.z) < 1e-12);
    assert.ok(Math.abs(hull.radius - ref.radius) < 1e-12);
    assert.ok(Math.abs(hull.depth - ref.depth) < 1e-12);
    assert.equal(hull.buried, 0);
    for (const face of hull.faces) {
      for (const v of rawPoints) {
        const d: number =
          face.normal.x * v.x + face.normal.y * v.y + face.normal.z * v.z - face.offset;
        assert.ok(d <= hull.tolerance);
      }
    }
    const mass = solidHullMass(hull);
    const refMass = solidHullMass(ref);
    const rawMass = solidHullMass(rawRef);
    assert.ok(mass !== null && refMass !== null && rawMass !== null);
    assert.ok(Math.abs(mass.volume - refMass.volume) < 1e-12);
    assert.ok(Math.abs(mass.volume - rawMass.volume) < 1e-12);
  });

  test("matches tessellated cone hull with base at +height/2 and apex at -height/2", () => {
    const shape = { type: "cone" as const, radius: 0.5, height: 1.6 };
    const { sides } = roundCounts(shape);
    const hull = assertClosedRoundHull("cone", shape.radius, shape.height, sides);
    const ref = referenceHull(shape);
    const rawPoints = rawTessellatedPoints(shape);
    const rawRef = buildPhysicalHullFaces(rawPoints);
    assert.equal(hull.faces.length, sides + 1);
    assert.equal(hull.faces.length, ref.faces.length);
    assert.equal(hull.faces.length, rawRef.faces.length);
    assert.equal(hull.vertices.length, sides + 1);
    assert.equal(hull.vertices.length, ref.vertices.length);
    assert.equal(hull.edges?.length, 2 * sides);
    assert.equal(hull.edges?.length, ref.edges?.length);
    assert.ok(Math.abs(hull.centre.x - ref.centre.x) < 1e-12);
    assert.ok(Math.abs(hull.centre.y - ref.centre.y) < 1e-12);
    assert.ok(Math.abs(hull.centre.z - ref.centre.z) < 1e-12);
    assert.ok(Math.abs(hull.radius - ref.radius) < 1e-12);
    assert.ok(Math.abs(hull.depth - ref.depth) < 1e-12);
    for (const face of hull.faces) {
      for (const v of rawPoints) {
        const d: number =
          face.normal.x * v.x + face.normal.y * v.y + face.normal.z * v.z - face.offset;
        assert.ok(d <= hull.tolerance);
      }
    }
    const mass = solidHullMass(hull);
    const refMass = solidHullMass(ref);
    const rawMass = solidHullMass(rawRef);
    assert.ok(mass !== null && refMass !== null && rawMass !== null);
    assert.ok(Math.abs(mass.volume - refMass.volume) < 1e-12);
    assert.ok(Math.abs(mass.volume - rawMass.volume) < 1e-12);
    assert.ok(Math.abs(mass.centerOfMass.y - refMass.centerOfMass.y) < 1e-12);
    assert.ok(Math.abs(mass.centerOfMass.y - rawMass.centerOfMass.y) < 1e-12);
  });

  test("satisfies closed-manifold, analytic polygon volume, and centroid invariants across n = 3, 5, 8, 24", () => {
    for (const sides of [3, 5, 8, 24]) {
      assertClosedRoundHull("cylinder", 0.4, 1.4, sides);
      assertClosedRoundHull("cone", 0.4, 1.4, sides);
    }
    // Analytic primitiveForm volume stays distinct from inscribed faceted hull volume.
    for (const type of ["cylinder", "cone"] as const) {
      const form = primitiveForm({ type, radius: 0.4, height: 1.4 });
      assert.ok(form.solid?.kind === "hull" && form.solid.hull);
      const faceted = solidHullMass(form.solid.hull)!;
      const analytic: number =
        type === "cylinder"
          ? Math.PI * 0.4 * 0.4 * 1.4
          : (Math.PI * 0.4 * 0.4 * 1.4) / 3;
      assert.ok(Math.abs(form.volume - analytic) < 1e-12);
      assert.ok(form.volume > faceted.volume);
    }
  });

  test("enforces O(n) structural counts, lazy table identity, and zero tessellation/QuickHull dependencies", () => {
    for (const n of [16, 64, 256]) {
      const cyl = roundPrimitiveHull("cylinder", 0.5, 1.0, n);
      assert.equal(typeof Object.getOwnPropertyDescriptor(cyl, "flat")?.get, "function");
      assert.equal(typeof Object.getOwnPropertyDescriptor(cyl, "edges")?.get, "function");
      const cylSlots: number = cyl.faces.reduce((sum, f) => sum + f.loop.length, 0);
      assert.deepEqual(
        [cyl.vertices.length, cyl.edges!.length, cyl.faces.length, cylSlots],
        [2 * n, 3 * n, n + 2, 6 * n],
      );
      assert.equal(cyl.edges, cyl.edges);
      assert.equal(cyl.flat, cyl.flat);

      const cone = roundPrimitiveHull("cone", 0.5, 1.0, n);
      assert.equal(typeof Object.getOwnPropertyDescriptor(cone, "flat")?.get, "function");
      assert.equal(typeof Object.getOwnPropertyDescriptor(cone, "edges")?.get, "function");
      const coneSlots: number = cone.faces.reduce((sum, f) => sum + f.loop.length, 0);
      assert.deepEqual(
        [cone.vertices.length, cone.edges!.length, cone.faces.length, coneSlots],
        [n + 1, 2 * n, n + 1, 4 * n],
      );
      assert.equal(cone.edges, cone.edges);
      assert.equal(cone.flat, cone.flat);
    }

    // Structural dependency guard: neither roundPrimitiveHull nor primitiveForm
    // may route back through tessellate or buildPhysicalHullFaces.
    const hullSource: string = readFileSync(
      join(__dirname, "roundPrimitiveHull.ts"),
      "utf8",
    );
    const primSource: string = readFileSync(
      join(__dirname, "primitiveForm.ts"),
      "utf8",
    );
    for (const source of [hullSource, primSource]) {
      const code: string = source
        .replace(/\/\*[\s\S]*?\*\//g, "")
        .replace(/\/\/[^\n]*/g, "");
      assert.equal(code.includes("tessellate"), false);
      assert.equal(code.includes("buildPhysicalHullFaces"), false);
    }
  });

  test("rejects unrepresentable subnormal half-height and overflowing dimensions cleanly", () => {
    assert.throws(
      () => roundPrimitiveHull("cylinder", 1, Number.MIN_VALUE, 12),
      RangeError,
    );
    assert.throws(
      () => roundPrimitiveHull("cone", 1, Number.MIN_VALUE, 12),
      RangeError,
    );
    for (const bad of [
      { type: "cylinder" as const, radius: 1e153, height: Number.MIN_VALUE },
      { type: "cone" as const, radius: 1e153, height: Number.MIN_VALUE },
      { type: "cylinder" as const, radius: Number.MAX_VALUE, height: 1 },
      { type: "cone" as const, radius: 1, height: Number.MAX_VALUE },
      { type: "cylinder" as const, radius: Number.MIN_VALUE, height: 1 },
    ]) {
      assert.throws(() => primitiveForm(bad), RangeError);
    }
  });
});

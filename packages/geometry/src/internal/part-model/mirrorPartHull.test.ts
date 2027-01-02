import type { IAutoMoviePartLeaf, IAutoMoviePhysicalHullFaces } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieGeometryModel } from "../../model/AutoMovieGeometryModel";
import { preparePhysicalHullLoop } from "../convex-hull/physical-hull/preparePhysicalHullLoop";
import { mirrorPartHull } from "./mirrorPartHull";

test("Transport hull incidence through rigid reflection without rediscovery", () => {
  const counts: number[] = [];
  for (const count of [16, 32]) {
    const outer = Array.from({ length: count }, (_, i) => ({
      x: Math.cos(2 * Math.PI * i / count),
      y: Math.sin(2 * Math.PI * i / count),
    }));
    const part: IAutoMoviePartLeaf = {
      type: "leaf", ports: {},
      element: {
        shape: { type: "extrusion", outer, depth: 1 },
        weight: { type: "measured", kg: 1 }, color: "#808080", roughness: 0.5,
      },
    };
    for (const mirror of ["x", "y", "z"] as const) {
      let offsets = 0;
      const hulls = new Set<IAutoMoviePhysicalHullFaces.IHull>();
      const assembled = AutoMovieGeometryModel.assemblePart({
        id: "prism", root: { part, mirror },
        formsOf: (request) => {
          const built = AutoMovieGeometryModel.buildForms(request);
          for (const form of built.value ?? []) {
            const hull = form.cell?.hull;
            if (!hull || hulls.has(hull)) continue;
            hulls.add(hull);
            for (const face of hull.faces) {
              const offset = face.offset;
              Object.defineProperty(face, "offset", { get() { ++offsets; return offset; } });
            }
          }
          return built;
        },
      });
      assert.ok(assembled.success, JSON.stringify(assembled.success ? null : assembled.errors));
      assert.equal(hulls.size, 1);
      assert.ok(offsets > 0);
      counts.push(offsets);
      for (const hull of hulls) {
        const points = hull.vertices;
        assert.equal(points.length, 2 * count);
        const reflected = mirrorPartHull(points, hull, mirror);
        // Recover incidence from the original supporting planes, independently
        // of the stored loops. A later tolerance change cannot add corners.
        const walk = preparePhysicalHullLoop(points);
        const planes = { ...hull, faces: hull.faces.map(({ normal, offset }) => {
          const members = points.map(({ x, y, z }) =>
            Math.abs(x * normal.x + y * normal.y + z * normal.z - offset) <= hull.tolerance);
          const loop = walk(members, normal).map((index) => points[index]!);
          assert.ok(loop.length === 4 || loop.length === count);
          return { normal, offset, loop };
        }) };
        assert.equal(planes.faces.filter(({ loop }) => loop.length === count).length, 2);
        assert.equal(planes.faces.length, count + 2);
        // Extrusion starts each side at its back edge. The plane walk
        // starts at the lowest projected vertex. Only a cyclic shift is free.
        assert.deepEqual(planes.faces.map((face, i) => {
          const stored = hull.faces[i]!.loop;
          const first = face.loop.indexOf(stored[0]!);
          assert.ok(first >= 0);
          const loop = [...face.loop.slice(first), ...face.loop.slice(0, first)];
          for (const [j, vertex] of loop.entries()) assert.equal(vertex, stored[j]);
          return { ...face, loop };
        }), hull.faces);
        const reflectedWalk = preparePhysicalHullLoop(reflected.points);
        assert.ok(reflected.hull);
        for (const face of reflected.hull.faces) {
          const { normal, offset } = face;
          const members = reflected.points.map(({ x, y, z }) =>
            Math.abs(x * normal.x + y * normal.y + z * normal.z - offset) <= hull.tolerance);
          const indices = reflectedWalk(members, normal);
          assert.deepEqual(face.loop, indices.map((index) => reflected.points[index]!));
          for (const [i, index] of indices.entries()) assert.equal(face.loop[i], reflected.points[index]);
        }
        assert.deepEqual(reflected, mirrorPartHull(points, planes, mirror));
        const twice = mirrorPartHull(reflected.points, reflected.hull, mirror);
        assert.deepEqual(twice.points, points);
        const aliased = [...points, points[0]!, {
          x: points[0]!.x / 2 + points[1]!.x / 2,
          y: points[0]!.y / 2 + points[1]!.y / 2,
          z: points[0]!.z,
        }];
        for (const tolerance of [hull.tolerance, 0.1])
          assert.deepEqual(
            mirrorPartHull(aliased, { ...hull, tolerance }, mirror),
            mirrorPartHull(aliased, { ...planes, tolerance }, mirror),
          );
        assert.deepEqual(mirrorPartHull(points, undefined, mirror), { points: reflected.points });
      }
    }
  }
  assert.ok(counts.every((n, i) => n <= 12 * (i < 3 ? 18 : 34)), JSON.stringify(counts));
});

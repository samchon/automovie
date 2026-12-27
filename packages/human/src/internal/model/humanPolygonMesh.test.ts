import assert from "node:assert/strict";

import {
  AutoMovieGeometryPhysicalHull,
  AutoMovieGeometryPhysicalHullFaces,
} from "@automovie/geometry";
import type {
  IAutoMovieFigureBone,
  IAutoMovieMesh,
  IAutoMovieRingModule,
  IAutoMovieVector3,
} from "@automovie/interface";
import { test } from "vitest";

import { humanPolygonMesh } from "./humanPolygonMesh";
import { humanRings } from "./humanRings";

test("a bind cannot assign two ring frames to the same named bone", (): void => {
  const bone: IAutoMovieFigureBone = {
    bone: "head", parent: null, position: [0, 1, 0], tip: [0, 1.2, 0], radius: 0.1,
  };
  const ambiguous = humanRings([bone, { ...bone, radius: 0.2 }]);
  assert.ok(!ambiguous.success);
  assert.deepEqual(ambiguous.errors[0]!.segments, ["bones", 1]);
  assert.equal(humanRings([{ ...bone, radius: 0 }]).success, false);
  assert.equal(humanRings([bone]).success, false);
});

test("a polygon band shares cap edges and retains the measured poles", (): void => {
  function ring(y: number): IAutoMovieRingModule.IRing {
    return {
      centre: { x: 0, y, z: 0 }, depth: 1, breadth: 2,
      points: [{ x: 0, y, z: 1 }, { x: 2, y, z: 0 }, { x: 0, y, z: -1 }, { x: -2, y, z: 0 }],
    };
  }
  const module: IAutoMovieRingModule = {
    bone: "head", axis: { x: 0, y: 1, z: 0 }, breadth: null,
    rings: [ring(0), ring(1)], pole: { x: 0, y: 2, z: 0 },
  };
  const mesh: IAutoMovieMesh = humanPolygonMesh(module);
  assert.deepEqual(mesh.positions.slice(0, 3), [0, 0, 1]);
  assert.deepEqual(mesh.positions.slice(-3), [0, 2, 0]);
  assert.equal(mesh.indices!.length, 48);
  const edges: Set<string> = new Set();
  for (let i: number = 0; i < mesh.indices!.length; i += 3)
    for (let j: number = 0; j < 3; ++j) {
      const a: number = mesh.indices![i + j]!;
      const b: number = mesh.indices![i + (j + 1) % 3]!;
      assert.ok(!edges.has(`${a}:${b}`));
      edges.add(`${a}:${b}`);
    }
  for (const edge of edges) assert.ok(edges.has(edge.split(":").reverse().join(":")));
  assert.throws(() => humanPolygonMesh({ ...module, rings: [ring(1)] }));

  // The solid of the band stands in the frame of its carrier, and a pole below takes the first number.
  const points: IAutoMovieVector3[] = [...ring(0).points, ...ring(1).points].map((p) => ({ ...p, y: p.y - 4 }));
  const solid = AutoMovieGeometryPhysicalHull.createShapeFactory().shape(
    "head.1", "skin", { x: 0, y: 0, z: 0 }, points, AutoMovieGeometryPhysicalHullFaces.build(points, false),
  );
  const asked: string[] = [];
  const closed: IAutoMovieRingModule = { ...module, basePole: { x: 0, y: -1, z: 0 } };
  const shared: IAutoMovieMesh = humanPolygonMesh(closed, (id) => {
    asked.push(id);
    return id === solid.id ? solid : undefined;
  });
  assert.deepEqual(asked, ["head.1"]);
  assert.deepEqual(shared, humanPolygonMesh(closed));
});

import type { IAutoMovieSolidCombination } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieGeometrySolid } from "../../geometry/solid/AutoMovieGeometrySolid";
import { AutoMovieGeometryModel } from "../../model/AutoMovieGeometryModel";
import { prepareMeshSelfContact } from "../mesh-crossing/prepareMeshSelfContact";
import { measureMeshPieces } from "../mesh-inspection/measureMeshPieces";
import { prepareSolidCombination } from "./prepareSolidCombination";

const a: IAutoMovieSolidCombination.IBox = { type: "box", min: [0, 0, 0], max: [0.1, 0.1, 0.1] };
const b: IAutoMovieSolidCombination.IBox = { type: "box", min: [0.09, 0, 0], max: [0.19, 0.1, 0.1] };
const union: IAutoMovieSolidCombination.IUnion = {
  type: "union", children: [{ type: "operand", name: "a" }, { type: "operand", name: "b" }],
};
const request: IAutoMovieSolidCombination = {
  operands: { a, b }, term: union, deviation: 0.00001, single: true, wall: { thickness: 0.006 },
};

test("hollows two joined cubes without a partition and opens the entire joined face with a rim", () => {
  // The middle section of each existing extrusion has a wall over the same two millimetres.
  const legacy = AutoMovieGeometryModel.buildForms({
    shape: {
      type: "extrusion", depth: 0.1, wall: { thickness: 0.006 },
      outer: [{ x: 0, y: 0 }, { x: 0.1, y: 0 }, { x: 0.1, y: 0.1 }, { x: 0, y: 0.1 }],
    },
    physical: true,
  });
  assert.ok(legacy.success);
  const previous = (x: number): boolean => legacy.value.some((form) =>
    form.cell!.hull.faces.every(({ normal, offset }) => normal.x * x + normal.y * 0.05 <= offset));
  assert.ok(!previous(0.093) && previous(0.095));
  assert.ok(previous(0.095 - 0.09) && !previous(0.097 - 0.09));

  const closed = AutoMovieGeometrySolid.prepare(request);
  assert.ok(closed.success, JSON.stringify(closed.success ? [] : closed.errors));
  const { result, contains } = closed.value;
  assert.equal(result.components, 1);
  assert.equal(result.handles, 0);
  assert.equal(measureMeshPieces(result.mesh).length, 2);
  assert.ok(Math.abs(result.volume * 1e9 - 521568) < 1e-8);
  for (const x of [0.007, 0.09, 0.094, 0.095, 0.096, 0.1, 0.183])
    assert.ok(!contains([x, 0.05, 0.05]));
  assert.ok(contains([0.006, 0.05, 0.05]) && contains([0.095, 0.05, 0.1]));
  assert.deepEqual(prepareMeshSelfContact(result.mesh)(result.mesh.positions).crossings, []);
  const top = { operand: "a", face: "z+" };
  const bottom = { operand: "b", face: "z-" };
  for (const open of [[top], [top, bottom]]) {
    const input = { ...request, wall: { thickness: 0.006, open } };
    const prepared = AutoMovieGeometrySolid.prepare(input);
    assert.ok(prepared.success, JSON.stringify(prepared.success ? [] : prepared.errors));
    const { contains: material, result: shell } = prepared.value;
    assert.equal(shell.components, 1);
    assert.equal(shell.handles, open.length - 1);
    assert.equal(measureMeshPieces(shell.mesh).length, 1);
    for (const x of [0.05, 0.095, 0.145]) {
      assert.ok(!material([x, 0.05, 0.1]));
      assert.equal(material([x, 0.05, 0]), open.length === 1);
      assert.ok(material([x, 0.003, 0.1]));
    }
    assert.deepEqual(prepareMeshSelfContact(shell.mesh)(shell.mesh.positions).crossings, []);
    for (const name of ["a", "b"])
      assert.ok(shell.ranges.some((row) => row.operand === name && row.face === "z+"));
    assert.ok(!shell.ranges.some((row) => row.face === (row.operand === "a" ? "x+" : "x-")));
    const direct = AutoMovieGeometrySolid.combine(input);
    assert.ok(direct.success);
    assert.deepEqual(direct.value, shell);
    const pairs: string[][] = [];
    prepareSolidCombination(input, (first, second) => pairs.push([first, second]));
    assert.deepEqual(pairs, [["a", "b"]]);
  }
});

test("refuses noncuboid offsets, hidden openings and invalid thickness without losing operands", () => {
  for (const [input, reason] of [
    [{ ...request, operands: { a, b: { ...b, max: [0.19, 0.05, 0.1] } } }, /does not fill/],
    [{ ...request, operands: { a, b: { ...b, min: [0.11, 0, 0] } } }, /joined box/],
    [{ ...request, operands: { a, b: {
      type: "cylinder", axis: "x", radius: 0.01, center: [0, 0, 0], height: 0.1,
    } } }, /joined box/],
    [{ ...request, term: { ...union, type: "intersection" } }, /joined box/],
    [{ ...request, wall: { thickness: 0.05 } }, /positive cavity/],
    [{ ...request, wall: { thickness: 0 } }, /positive finite/],
    [{ ...request, wall: { thickness: 0.006, open: [{ operand: "a", face: "x+" }] } }, /not exposed/],
    [{ ...request, operands: { a, b: a },
      wall: { thickness: 0.006, open: [{ operand: "b", face: "y+" }] } }, /not exposed/],
    [{ ...request, wall: { thickness: 0.006, open: [{ operand: "stale", face: "y-" }] } }, /not exposed/],
  ] as const) {
    const failed = AutoMovieGeometrySolid.prepare(input);
    assert.ok(!failed.success);
    assert.equal(failed.value.operands, input.operands);
    assert.match(failed.errors[0]!.reason, reason);
    assert.equal(failed.errors[0]!.segments[0], "wall");
  }
});

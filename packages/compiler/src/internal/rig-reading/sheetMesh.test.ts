import { nclose } from "@automovie/config";
import { AutoMovieGeometryQuaternion, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieRigSolid, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { ISheetForm } from "./ISheetForm";
import { heldPoints } from "./heldPoints";
import { joinSheets } from "./joinSheets";
import { sheetForm } from "./sheetForm";
import { sheetMesh } from "./sheetMesh";

const turned = AutoMovieGeometryQuaternion.normalize({ x: 0.3, y: -0.2, z: 0.5, w: 0.7 });
const place = { position: { x: 1, y: 2, z: 3 }, rotation: turned };
const axis = (x: number, y: number, z: number): IAutoMovieVector3 => AutoMovieGeometryQuaternion.rotateVector(turned, { x, y, z });
const board: IAutoMovieRigSolid = { kind: "box", id: "board", material: "pulp", halfExtents: { x: 0.15, y: 0.001, z: 0.1 }, transform: place };

/** Area of a flat mesh, with each triangle counted as positive. */
function areaOf({ points, triangles }: ReturnType<typeof sheetMesh>): number {
  let sum: number = 0;
  for (let first: number = 0; first < triangles.length; first += 3) {
    const [a, b, c] = [0, 1, 2].map((corner) => points[triangles[first + corner]!]!);
    const area: number = Math.abs((b!.x - a!.x) * (c!.z - a!.z) - (b!.z - a!.z) * (c!.x - a!.x)) / 2;
    assert.ok(area > 0);
    sum += area;
  }
  return sum;
}

describe("The mesh of a sheet", (): void => {
  test("lies in the middle of a turned board, with its rows along the first thread", (): void => {
    const form = sheetForm(board, axis(1, 0, 0));
    assert.ok(form !== null);
    assert.ok(nclose(form.thickness, 0.002, 0.000002) && nclose(form.area, 0.06, 0.00006));
    assert.ok(nclose(Math.abs(AutoMovieGeometryVector3.dot(form.along, axis(1, 0, 0))), 1, 0.001));
    const mesh = sheetMesh(form, 0.04);
    // 0.3 m in 8 cells and 0.2 m in 5.
    assert.equal(mesh.points.length, 9 * 6);
    assert.equal(mesh.triangles.length, 3 * 2 * 8 * 5);
    assert.ok(nclose(areaOf(mesh), 0.06, 0.00006));
    for (const { x, z } of mesh.points) {
      const point: IAutoMovieVector3 = AutoMovieGeometryVector3.add(form.origin, AutoMovieGeometryVector3.add(
        AutoMovieGeometryVector3.scale(form.along, x), AutoMovieGeometryVector3.scale(form.across, z),
      ));
      const own = AutoMovieGeometryVector3.subtract(point, place.position);
      assert.ok(nclose(AutoMovieGeometryVector3.dot(own, axis(0, 1, 0)), 0, 0.001));
      assert.ok(Math.abs(AutoMovieGeometryVector3.dot(own, axis(1, 0, 0))) <= 0.15 + 0.001);
    }
  });

  test("covers a round outline without an empty triangle", (): void => {
    const count: number = 24;
    const round: readonly IAutoMovieVector3[] = Array.from({ length: count }, (_, index) => ({
      x: Math.cos((2 * Math.PI * index) / count), y: 0, z: Math.sin((2 * Math.PI * index) / count),
    }));
    const area: number = (count / 2) * Math.sin((2 * Math.PI) / count);
    const covered: readonly number[] = [0.2, 0.1, 0.05].map((cell) => areaOf(sheetMesh({ outline: round }, cell)));
    // The rows cut corners off, fewer the closer they lie.
    assert.ok(covered.every((one, index) => one <= area + 0.001 && one > (covered[index - 1] ?? 0.9 * area)));
  });

  test("is refused for a thread through the sheet and for a round solid", (): void => {
    assert.equal(sheetForm(board, axis(0, 1, 0)), null);
    assert.equal(sheetForm({ kind: "sphere", id: "ball", material: "pulp", radius: 1, transform: place }, axis(1, 0, 0)), null);
  });
});

describe("The pieces of a wall", (): void => {
  const count: number = 8;
  const thickness: number = 0.002;
  const at = (index: number, radius: number, y: number): IAutoMovieVector3 => {
    const angle: number = (2 * Math.PI * (index % count)) / count;
    return { x: radius * Math.cos(angle), y, z: radius * Math.sin(angle) };
  };
  /** The sides of a tube of eight sides that narrows downward, in two rows. */
  const forms: readonly ISheetForm[] = [[0.3, 0.2, 0.1], [0.1, 0.1, 0]].flatMap(([wide, top, low], row) =>
    Array.from({ length: count }, (_, index): ISheetForm => {
      const [upper, lower] = row === 0 ? [wide!, 0.2] : [0.2, wide!];
      const form = sheetForm({
        kind: "hull", id: `${row}/${index}`, material: "pulp", transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
        points: [[index, 0], [index + 1, 0], [index, thickness], [index + 1, thickness]].flatMap(([side, off]) =>
          [at(side!, upper + off!, top!), at(side!, lower + off!, low!)]),
      }, { x: 0, y: 1, z: 0 });
      assert.ok(form !== null);
      return form;
    }));
  const mesh = joinSheets(forms, 0.05);
  assert.ok(mesh !== null);

  test("become one mesh without a gap, whose only borders are its two mouths", (): void => {
    const edges: Map<string, number> = new Map();
    for (const { triangles } of mesh.pieces)
      for (let first: number = 0; first < triangles.length; first += 3)
        for (const [from, to] of [[0, 1], [1, 2], [2, 0]] as const) {
          const [a, b] = [triangles[first + from]!, triangles[first + to]!];
          assert.ok(AutoMovieGeometryVector3.distance(mesh.points[a]!, mesh.points[b]!) <= 0.05);
          // Two triangles pass their edge in opposite ways.
          edges.set(`${a},${b}`, (edges.get(`${a},${b}`) ?? 0) + 1);
        }
    assert.ok([...edges.values()].every((times) => times === 1));
    for (const key of edges.keys()) {
      const [a, b] = key.split(",").map(Number) as [number, number];
      if (edges.has(`${b},${a}`)) continue;
      const heights: readonly number[] = [a, b].map((point) => mesh.points[point]!.y);
      assert.ok([0, 0.2].some((mouth) => heights.every((height) => Math.abs(height - mouth) <= thickness)));
    }
  });

  test("are held all around by a ring at the mouth and by nothing on the other side", (): void => {
    const rim: readonly number[] = heldPoints(mesh, Array.from({ length: count }, (_, index) => at(index, 0.3, 0.2)));
    mesh.points.forEach((point, index) => {
      if (Math.abs(point.y - 0.2) <= thickness) assert.ok(rim.includes(index));
      if (point.y < 0.1) assert.ok(!rim.includes(index));
    });
    const pin: readonly number[] = heldPoints(mesh, [at(0, 0.3, 0.2)]);
    assert.ok(pin.length > 0 && pin.every((index) => mesh.points[index]!.x > 0.2));
  });

  test("are no sheet where they stand apart", (): void => {
    assert.equal(joinSheets([forms[0]!, forms[4]!], 0.05), null);
  });
});

describe("The points by which a sheet is held", (): void => {
  const form: ISheetForm = {
    origin: { x: 0, y: 0, z: 0 }, along: { x: 1, y: 0, z: 0 }, across: { x: 0, y: 0, z: 1 }, thickness: 0.01, area: 8,
    outline: [{ x: 0, y: 0, z: 0 }, { x: 4, y: 0, z: 0 }, { x: 4, y: 0, z: 2 }, { x: 0, y: 0, z: 2 }],
  };
  const { points, triangles } = sheetMesh(form, 1);
  const held = (...shape: readonly (readonly [number, number])[]): readonly (readonly [number, number])[] =>
    heldPoints({ points, pieces: [{ form, triangles }] }, shape.map(([x, z]) => ({ x, y: 0, z })))
      .map((index) => [points[index]!.x, points[index]!.z]);

  test("are the corners of each triangle that is touched", (): void => {
    assert.equal(held([0.7, 0.2]).length, 3);
    // An edge that is held along its whole length keeps all of its points.
    assert.deepEqual(held([0, 0], [4, 0]).filter(([, z]) => z === 0).map(([x]) => x), [0, 1, 2, 3, 4]);
    assert.equal(held([0, 0], [4, 0], [4, 2], [0, 2]).length, points.length);
  });

  test("are the nearest ones to a shape beside the sheet", (): void => {
    assert.deepEqual(held([1.1, -0.5], [2.9, -0.5]), [[1, 0], [3, 0]]);
  });
});

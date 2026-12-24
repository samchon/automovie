import { nclose } from "@automovie/config";
import { AutoMovieGeometryQuaternion, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieRigSolid, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { sheetForm } from "./sheetForm";
import { sheetMesh } from "./sheetMesh";
import { touchedPoints } from "./touchedPoints";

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

describe("The points by which a sheet is held", (): void => {
  const { points, triangles } = sheetMesh({ outline: [
    { x: 0, y: 0, z: 0 }, { x: 4, y: 0, z: 0 }, { x: 4, y: 0, z: 2 }, { x: 0, y: 0, z: 2 },
  ] }, 1);
  const held = (...shape: readonly (readonly [number, number])[]): readonly (readonly [number, number])[] =>
    [...touchedPoints(points, triangles, shape.map(([x, z]) => ({ x, y: 0, z })))].map((index) => [points[index]!.x, points[index]!.z]);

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

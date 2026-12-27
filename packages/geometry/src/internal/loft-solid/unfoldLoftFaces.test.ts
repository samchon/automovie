import assert from "node:assert/strict";
import { test } from "vitest";

import { findTurnedLoftFaces } from "./findTurnedLoftFaces";
import { unfoldLoftFaces } from "./unfoldLoftFaces";

const SIDE: number = 6;

/** A flat sheet of six by six vertices, one apart, that faces along z. */
function sheet(): {
  positions: number[];
  normals: number[];
  faces: number[][];
  neighbors: Set<number>[];
  creased: boolean[];
} {
  const positions: number[] = [];
  const normals: number[] = [];
  const faces: number[][] = [];
  for (let y = 0; y < SIDE; ++y)
    for (let x = 0; x < SIDE; ++x) {
      positions.push(x, y, 0);
      normals.push(0, 0, 1);
      const id: number = y * SIDE + x;
      if (x + 1 < SIDE && y + 1 < SIDE)
        faces.push([id, id + 1, id + SIDE + 1, id + SIDE]);
    }
  const neighbors: Set<number>[] = Array.from(
    { length: SIDE * SIDE },
    () => new Set(),
  );
  for (const face of faces)
    face.forEach((id, i) => {
      const next: number = face[(i + 1) % face.length]!;
      neighbors[id]!.add(next);
      neighbors[next]!.add(id);
    });
  return {
    positions, normals, faces, neighbors, creased: neighbors.map(() => false),
  };
}

const unfold = (contour: ReturnType<typeof sheet>): void =>
  unfoldLoftFaces({
    ...contour,
    crossing: () => null,
    land: (id) => {
      contour.positions[3 * id + 2] = 0;
      return () => undefined;
    },
    reflect: () => {},
  });

test("a vertex beyond the faces around it goes back between its neighbors", () => {
  const contour = sheet();
  const id: number = 2 * SIDE + 2;
  contour.positions[3 * id] = 3.6;
  contour.positions[3 * id + 1] = 3.4;
  assert.ok(findTurnedLoftFaces(contour).length > 0);
  unfold(contour);
  assert.equal(findTurnedLoftFaces(contour).length, 0);
});

test("a contour without a turned face stays as it is", () => {
  const contour = sheet();
  const before: number[] = contour.positions.slice();
  unfold(contour);
  assert.deepEqual(contour.positions, before);
});

test("a vertex on a crease leaves neither the crease nor its corner", () => {
  const contour = sheet();
  // The crease runs along y = 2 from one side of the sheet to the other.
  for (let x = 0; x < SIDE; ++x) contour.creased[2 * SIDE + x] = true;
  const id: number = 3 * SIDE + 2;
  contour.positions[3 * id + 1] = 1.2;
  assert.ok(findTurnedLoftFaces(contour).length > 0);
  unfold(contour);
  assert.equal(findTurnedLoftFaces(contour).length, 0);
  for (let x = 0; x < SIDE; ++x)
    assert.equal(contour.positions[3 * (2 * SIDE + x) + 1], 2);
  assert.equal(contour.positions[3 * (2 * SIDE)], 0);
  assert.equal(contour.positions[3 * (2 * SIDE + SIDE - 1)], SIDE - 1);
});

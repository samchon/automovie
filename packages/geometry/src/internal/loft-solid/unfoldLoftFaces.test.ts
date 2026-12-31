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
  let reads = 0;
  const input = {
    ...contour,
    turned: findTurnedLoftFaces(contour),
    positions: new Proxy(contour.positions, {
      get(target, key, receiver): unknown {
        if (typeof key === "string" && /^\d+$/.test(key)) ++reads;
        return Reflect.get(target, key, receiver);
      },
    }),
    crossing: () => null,
    land: () => () => undefined,
    reflect: () => {},
  };
  unfoldLoftFaces(input);
  assert.equal(reads, 0);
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

test("unfoldLoftFaces prepares static vertex rings once across multiple unfolding rounds", () => {
  const contour = sheet();
  // Push one interior vertex beyond its opposite corner so unfolding requires two rounds when land caps round 0.
  const idA: number = 2 * SIDE + 2;
  contour.positions[3 * idA] = 3.8;
  contour.positions[3 * idA + 1] = 3.6;
  let idALookups: number = 0;
  const trackedFaces = contour.faces.map((face) => {
    const wrapped = face.slice();
    const origIndexOf = wrapped.indexOf.bind(wrapped);
    wrapped.indexOf = ((value: number, from?: number): number => {
      if (value === idA) ++idALookups;
      return origIndexOf(value, from);
    }) as typeof wrapped.indexOf;
    return wrapped;
  });
  let idAMoves: number = 0;
  const fixedPositions: number[] = contour.positions.slice();
  unfoldLoftFaces({
    ...contour,
    faces: trackedFaces,
    crossing: () => null,
    land: (id) => {
      if (id !== idA) {
        // Keep neighbour vertices fixed so idA alone carries both unfolding rounds.
        contour.positions[3 * id] = fixedPositions[3 * id]!;
        contour.positions[3 * id + 1] = fixedPositions[3 * id + 1]!;
        contour.positions[3 * id + 2] = fixedPositions[3 * id + 2]!;
      } else if (idAMoves === 0) {
        // Move partially back toward (2, 2) so margin improves while faces stay turned, forcing a second round.
        contour.positions[3 * id] = 3.2;
        contour.positions[3 * id + 1] = 3.1;
      }
      contour.positions[3 * id + 2] = 0;
      return () => {
        if (id === idA) ++idAMoves;
      };
    },
    reflect: () => {},
  });
  assert.equal(findTurnedLoftFaces(contour).length, 0);
  assert.ok(idAMoves >= 2, `expected >= 2 accepted rounds on idA, got ${idAMoves}`);
  // Vertex idA has 4 incident faces; preparing its static ring once calls indexOf(idA) at most 4 times across all rounds.
  assert.ok(
    idALookups <= 4,
    `expected <= 4 static face.indexOf(idA) calls across all rounds, got ${idALookups}`,
  );
});

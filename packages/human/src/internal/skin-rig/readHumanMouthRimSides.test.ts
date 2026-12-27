import type { IAutoMovieConstructionDiagnostic } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { readHumanMouthRimSides } from "./readHumanMouthRimSides";

test("names no side of a skin without a mouth", (): void => {
  assert.deepEqual(
    [...readHumanMouthRimSides([0, 1, 2], [0, 0, 0, 0, 1, 0, 0, 1, 1], ["trunk"], [0, 0, 0, 0, 1, 0, 0, 1, 1])],
    [0, 0, 0],
  );
});

test.each([0, 1e-6, -1e-6])("names closed lips by the skin over them, whatever rounding leaves between their rims (%s)", (gap: number): void => {
  // Both rims run from corner 0 to corner 3 at one height, one through 1 and the other through 2.
  // The skin lies over 1 at 4 and under 2 at 5, and the lining closes the opening behind them at 6.
  const positions: number[] = [
    0, 0, -1, 0, 0, 0, 0, gap, 0, 0, 0, 1,
    0, 1, 0, 0, -1, 0, -1, 0, 0,
  ];
  const indices: number[] = [
    0, 1, 4, 1, 3, 4, 2, 0, 5, 3, 2, 5,
    1, 0, 6, 3, 1, 6, 0, 2, 6, 2, 3, 6,
  ];
  const coordinates: number[] = positions.map((_: number, i: number): number => (i === 18 ? 1 : 0));
  for (const order of [indices, indices.slice().reverse()]) {
    const visits = new Uint32Array(order.length);
    const faces = new Proxy(order, {
      get(target, key) {
        if (typeof key === "string" && /^\d+$/u.test(key)) ++visits[Number(key)]!;
        return Reflect.get(target, key);
      },
    });
    assert.deepEqual(
      [...readHumanMouthRimSides(faces, coordinates, ["head.mass", "mouth.sac"], positions)],
      [1, 1, -1, 1, 0, 0, 0],
    );
    assert.ok(visits.every((count) => count === 2));
  }
});

test("opposite edges cancel and a broken rim keeps its diagnostic", () => {
  const notes: IAutoMovieConstructionDiagnostic[] = [];
  const read = (indices: number[]) => readHumanMouthRimSides(
    indices, [0, 0, 0, 0, 0, 0, 1, 0, 0, 1, 0, 0],
    ["head.mass", "mouth.sac"], [0, 0, -1, 0, 0, 1, 0, 1, 0, 0, -1, 0], notes,
  );
  assert.deepEqual(read([0, 1, 2, 1, 0, 3]), new Int8Array(4));
  assert.deepEqual(notes, []);
  assert.deepEqual(read([0, 1, 2]), new Int8Array(4));
  assert.deepEqual(notes.map(({ node, contract }) => [node, contract]),
    [["mouth", "the edge of the mouth forms one loop"]]);
});

import type { IAutoMovieResolvedStaging, IAutoMovieResolvedStatement } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { stillSolid } from "./stillSolid";

/** Two bodies of a base and an arm with one solid each, so the solids of the second are 2 and 3 among all. */
const BODIES = [0, 1].map(() => ({
  rig: {
    links: [{ id: "base" }, { id: "arm" }],
    rig: { links: [{ id: "base", solids: [{}] }, { id: "arm", solids: [{}] }] },
  },
})) as unknown as IAutoMovieResolvedStaging["bodies"];

/** The arm of the first body is named as a whole link, that of the second by its single solid. */
const SETS = [
  { parts: [{ body: 0, links: Int32Array.of(1), solids: new Int32Array() }], carried: false },
  { parts: [{ body: 1, links: new Int32Array(), solids: Int32Array.of(1) }], carried: false },
];

function still(law: object, a: number, b: number, type = "meeting"): number | null {
  return stillSolid(
    { statement: { type, law }, sets: SETS } as unknown as Pick<IAutoMovieResolvedStatement, "statement" | "sets">,
    BODIES,
    Int32Array.of(0, 2),
    (solid) => (solid < 2 ? 0 : 1),
    { a, b },
  );
}

describe("The side of a pair that a solid meeting leaves as it is", (): void => {
  test.each([
    ["a", 1, 3, 3],
    ["a", 3, 1, 3],
    ["b", 1, 3, 1],
    ["b", 3, 1, 1],
  ] as const)("when %s moves, the pair %i and %i holds %i", (moves, a, b, held): void => {
    assert.equal(still({ type: "solid", moves }, a, b), held);
  });

  test.each([
    ["a", 0, 3, 3],
    ["a", 1, 2, 2],
    ["b", 0, 3, 0],
    ["b", 1, 2, 1],
  ] as const)("when %s moves, the one named solid of %i and %i tells the sides and %i is held", (moves, a, b, held): void => {
    assert.equal(still({ type: "solid", moves }, a, b), held);
  });

  test("a meeting that changes neither side keeps no pair", (): void => {
    assert.equal(still({ type: "solid", moves: "none" }, 1, 3), null);
  });

  test("both may move where no side is named, the sides cannot be told, or the statement is another", (): void => {
    assert.equal(still({ type: "solid" }, 1, 3), -1);
    assert.equal(still({ type: "solid", moves: "a" }, 0, 2), -1);
    assert.equal(still({ type: "hold", moves: "a" }, 1, 3), -1);
    assert.equal(still({ type: "solid", moves: "a" }, 1, 3, "goal"), -1);
  });
});

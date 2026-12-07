import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieArchetypeRefusal } from "../../core/AutoMovieArchetypeRefusal";
import { refuseTowingArchetypeTowing } from "./refuseTowingArchetypeTowing";

describe("refuseTowingArchetypeTowing", (): void => {
  test("refuses the trailer's coupling on the named axis with the reason and the towing fix", (): void => {
    assert.throws(
      (): never => refuseTowingArchetypeTowing("wagon", "hitch", "steering", "The lock is exceeded"),
      (error: unknown): boolean =>
        error instanceof AutoMovieArchetypeRefusal &&
        error.kind === "parameter" &&
        error.archetype === "wagon" &&
        error.axis === "steering" &&
        error.value === "hitch" &&
        error.feasible === null &&
        error.reason === "The lock is exceeded" &&
        /towing geometry/.test(error.fix),
    );
  });
});

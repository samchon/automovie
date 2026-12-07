import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieActionCall } from "@automovie/interface";

import { performShotActors } from "./performShotActors";

describe("performShotActors", (): void => {
  test("lists one actor, an actor array or none", (): void => {
    const of = (actor: unknown): string[] => performShotActors({ actor } as unknown as IAutoMovieActionCall);
    assert.deepEqual(of("a"), ["a"]);
    assert.deepEqual(of(["a", "b"]), ["a", "b"]);
    assert.deepEqual(of(undefined), []);
  });
});

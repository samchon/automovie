import type { IAutoMovieActionCall } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { performShotActors } from "./performShotActors";

describe("performShotActors", (): void => {
  test("lists one actor, an actor array or none", (): void => {
    const of = (actor: unknown): string[] => performShotActors({ actor } as unknown as IAutoMovieActionCall);
    assert.deepEqual(of("a"), ["a"]);
    assert.deepEqual(of(["a", "b"]), ["a", "b"]);
    assert.deepEqual(of(undefined), []);
  });
});

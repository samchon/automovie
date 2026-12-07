import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieActorContext } from "@automovie/interface";

import { actorAimPoint } from "./actorAimPoint";

const context = { eyeHeight: 1.6 } as IAutoMovieActorContext;

describe("actorAimPoint", (): void => {
  test("lifts a placed actor's point by its eye height", (): void => {
    assert.deepEqual(actorAimPoint({ node: "a", position: { x: 1, y: 0.5, z: -2 }, context }), { x: 1, y: 2.1, z: -2 });
  });

  test("keeps the borrowed point of a staged node without a context", (): void => {
    const position = { x: 1, y: 2, z: 3 };
    assert.equal(actorAimPoint({ node: "lamp", position, context: null }), position);
  });

  test("an unplaced node has no point", (): void => {
    assert.equal(actorAimPoint({ node: "a", position: null, context }), null);
  });
});

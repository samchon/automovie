import type { IAutoMovieMotionMovementLegged } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareLeggedMovement } from "./prepareLeggedMovement";

test("a legged movement refuses every part no service plays, each at its own path", (): void => {
  const movement = {
    type: "legged",
    table: {},
    body: {},
    trajectory: { leader: "horse" },
    breath: {},
    twitches: [],
  } as unknown as IAutoMovieMotionMovementLegged;
  const result = prepareLeggedMovement(movement);
  assert.ok(!result.success);
  assert.deepEqual(
    result.errors.map((error) => ("path" in error ? error.path : error.axis)),
    ["$input.breath", "$input.twitches", "$input.trajectory"],
  );
});

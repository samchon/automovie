import { observeWork } from "@automovie/config";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsMassMovement } from "./AutoMovieKinematicsMassMovement";

test("excluded mass movement performs zero work observer charges", (): void => {
  assert.throws(
    () =>
      observeWork((work) =>
        AutoMovieKinematicsMassMovement.move(
          {
            gravity: { x: 0, y: -9.80665, z: 0 },
            groups: [],
            holds: [],
            tolerance: 1e-3,
          },
          work,
        )),
    /charges no work/,
  );
});

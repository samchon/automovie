import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMoviePartLeaf } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieEnvironmentTrack } from "../index";
import { plainBox } from "../internal/test/place-changes/plainBox";

test("runs a different vehicle on the same track by its running site", () => {
  using compiler = new AutoMovieCompiler();
  for (const [length, front] of [[3, 14], [5, 16]] as const) {
    const car: IAutoMoviePartLeaf = {
      ...plainBox([1, 1, length]),
      sites: {
        running: {
          frame: { xyz: [0, 0, 1 - length / 2], xyzw: [0, 0, 0, 1] },
          surface: { type: "point" },
        },
      },
    };
    const travel = (runs: string) => compiler.environment.compile({
      type: "environment", id: "line",
      entries: [{
        type: "place", id: "track",
        content: AutoMovieEnvironmentTrack.carrier({
          way: { direction: { x: 0, y: 0, z: 1 } },
          cars: [{ id: "car", model: car, runs, rest: 12 }],
        }),
      }],
    });
    const result = travel("running");
    assert.ok(result.success, JSON.stringify(!result.success && result.errors));
    assert.equal(result.value.placements[0]!.bounds!.max.z, front);
    const missing = travel("absent");
    assert.equal(missing.success, false);
    assert.ok(missing.errors.some(({ path }) => path.endsWith(".runs")));
    assert.equal(missing.value!.placements.length, 1);
    assert.notEqual(missing.value!.placements[0]!.bounds!.max.z, front);
  }
});

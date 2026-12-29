import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMoviePartLeaf } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieEnvironmentTrack } from "../index";
import { plainBox } from "../internal/test/place-changes/plainBox";

test("follows the named running site without a second frame at the platform", () => {
  using compiler = new AutoMovieCompiler();
  const travel = (length: number, site?: string) => {
    const car: IAutoMoviePartLeaf = {
      ...plainBox([1, 1, length]),
      sites: {
        running: {
          frame: { xyz: [0, 0, 1 - length / 2], xyzw: [0, 0, 0, 1] },
          surface: { type: "point" },
        },
      },
    };
    const space = AutoMovieEnvironmentTrack.trackedRideSpace({
      id: "route",
      ways: [{
        id: "rail", way: { points: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 20 }] },
        stops: [{ id: "dock", at: 12, place: "stops/dock" }],
      }],
      cars: [{ name: "car", way: "rail", part: car, site, rest: 12 }],
      platforms: [{
        name: "stops/dock", frame: { xyz: [2, 0, 12], xyzw: [0, 0, 0, 1] },
        use: { part: plainBox([2, 0.2, 6]) },
      }],
    });
    assert.ok(!("frame" in space.places[0]!));
    return compiler.environment.compile({ type: "environment", id: "station", entries: [], space });
  };
  for (const [length, site, front] of [[3, "running", 14], [5, "running", 16], [5, undefined, 14.5]] as const) {
    const result = travel(length, site);
    assert.ok(result.success, JSON.stringify(!result.success && result.errors));
    const car = result.value.placements.find(({ path }) => path[0] === "car");
    assert.equal(car!.bounds!.max.z, front);
  }
  const missing = travel(3, "absent");
  assert.equal(missing.success, false);
  assert.ok(missing.errors.some(({ reason }) => reason.includes("running")));
  assert.ok(missing.value?.placements.some(({ path }) => path[0] === "stops/dock"));
});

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

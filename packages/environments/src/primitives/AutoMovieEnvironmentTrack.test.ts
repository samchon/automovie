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

test("trackedRideSpace moves an attached platform with its stop and rejects the stop of another", () => {
  using compiler = new AutoMovieCompiler();
  const car = {
    ...plainBox([1, 1, 1]),
    sites: { door: { frame: { xyz: [0.4, 0.5, 0], xyzw: [0, 0, 0, 1] }, surface: { type: "point" } } },
  } as const;
  const deck = {
    ...plainBox([2, 0.2, 3]),
    ports: { edge: {
      frame: { xyz: [-1, 0.1, 0], xyzw: [0, Math.SQRT1_2, 0, Math.SQRT1_2] }, accepts: "base",
    } },
  } as const;
  const read = (session: AutoMovieCompiler, at: number, stop = "north/1") => {
    const space = AutoMovieEnvironmentTrack.trackedRideSpace({
      id: "route",
      ways: [{ id: "rail", way: { points: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 20 }] }, stops: [
        { id: "north/1", at, place: "near" }, { id: "north", at: 14, place: "far" },
      ] }],
      cars: [
        { name: "car/1", way: "rail", part: car, rest: 2 }, { name: "car", way: "rail", part: car, rest: 17 },
      ],
      platforms: [
        { name: "near", use: { part: deck }, atStop: {
          way: "rail", stop, car: "car/1", boarding: "door", side: "+x", edge: "edge", gap: 0.1,
        } },
        { name: "far", use: { part: deck }, frame: { xyz: [3, 0, 14], xyzw: [0, 0, 0, 1] } },
      ],
    });
    const result = session.environment.compile({ type: "environment", id: "station", entries: [], space });
    assert.ok(result.value, JSON.stringify(!result.success && result.errors));
    return {
      places: result.value.placements.map(({ path, frame }) => ({ path, frame })),
      errors: result.success ? [] : result.errors.map(({ kind, segments, value, reason }) => [kind, segments, value, reason]),
    };
  };
  const first = read(compiler, 4);
  for (const at of [4, 7, 4]) {
    using fresh = new AutoMovieCompiler();
    const shot = read(compiler, at);
    assert.deepEqual(shot, read(fresh, at));
    assert.deepEqual(shot.errors, []);
    assert.deepEqual(shot.places.map(({ path }) => path), [["car/1"], ["car"], ["near"], ["far"]]);
    // The door is 0.4 m from the way. The gap and half of the 2 m deck lie beyond it.
    const { x, y, z } = shot.places[2]!.frame.position;
    assert.ok(Math.hypot(x - 1.5, y - 0.4, z - at) < 0.0005, JSON.stringify({ x, y, z }));
    for (const i of [0, 1, 3]) assert.deepEqual(shot.places[i], first.places[i]);
  }
  using fresh = new AutoMovieCompiler();
  const wrong = read(compiler, 4, "north");
  assert.deepEqual(read(fresh, 4, "north"), wrong);
  assert.deepEqual(wrong.errors, [
    ["dependency", ["space", "places", 2, "atStop", "stop"], "north", 'This stop names "far" as its platform.'],
    ["dependency", ["space", "ways", 0, "stops", 0, "place"], "near", "A stop needs an independent waiting platform."],
  ]);
  assert.deepEqual(wrong.places, first.places.filter(({ path }) => path[0] !== "near"));
  assert.deepEqual(read(compiler, 4), first);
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

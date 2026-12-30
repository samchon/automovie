import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieEnvironmentRide } from "../../index";
import { plainBox } from "../../internal/test/place-changes/plainBox";

test("carries the deck finish into the displayed ride without changing its track or car", () => {
  using compiler = new AutoMovieCompiler();
  const color = "#bb8899";
  const timber = { color, material: "wood", roughness: 0.75 };
  const material = { id: "deck", appearance: { metallic: 0.625, roughness: 0.375, source: "deck specification" } };
  const read = (session: AutoMovieCompiler, finish?: AutoMovieEnvironmentRide.IPlatform["finish"]) => {
    const space = AutoMovieEnvironmentRide.trackedRideSpace({
      id: "line",
      path: { join: "straight", points: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 12 }] },
      rail: { gauge: 1.25, width: 0.125, height: 0.25, segments: 4 },
      platform: { width: 2, length: 3, thickness: 0.25, finish },
      stations: [{ id: "start", frame: { xyz: [2, 0, 4], xyzw: [0, 0, 0, 1] }, at: 4 }],
      cars: [{ id: "car", part: plainBox([1, 1, 1]), rest: 2 }],
    });
    const result = session.environment.compile({ id: "park", type: "environment", entries: [], space });
    assert.ok(result.value, JSON.stringify(!result.success && result.errors));
    const display = session.environment.display(result.value);
    assert.ok(display.value, JSON.stringify(!display.success && display.errors));
    const deck = result.value.placements.find(({ path }) => path[0] === "stops/start");
    const surface = display.value.find(({ placement }) => placement === deck?.id)?.model.materials[0];
    const track = session.environment.track({ environment: result.value, path: ["track"] });
    assert.ok(track.value);
    const outlines = track.value.sections?.find(({ id }) => id === "track")?.outlines;
    assert.ok(outlines);
    return {
      outlines,
      car: result.value.placements.find(({ path }) => path[0] === "car")?.bounds,
      deck: deck?.bounds,
      name: surface?.name,
      appearance: [surface?.metallic, surface?.roughness],
      errors: result.success ? [] : result.errors,
      displayErrors: display.success ? [] : display.errors,
      warnings: result.warnings ?? [],
    };
  };
  const before = read(compiler, timber);
  assert.ok(before.car && before.deck);
  assert.equal(before.outlines[1]![0]!.x, 0.5625);
  assert.deepEqual(before.errors, []);
  assert.deepEqual(before.appearance, [0, 0.75]);
  const edits = [
    { ...timber, metallic: 0.875 },
    { color, material },
    { color, material, metallic: 0 },
    { color, material, roughness: 0 },
    { color, roughness: 0.75 },
    undefined,
    { ...timber, metallic: 1.5 },
    timber,
  ];
  const results = edits.map((finish) => {
    using fresh = new AutoMovieCompiler();
    const changed = read(compiler, finish);
    return { changed, rebuilt: read(fresh, finish) };
  });
  const expected = [
    [0.875, 0.75], [0.625, 0.375], [0, 0.375], [0.625, 0], [0, 0.75], [0, 0.8], [1, 0.75], [0, 0.75],
  ];
  assert.deepEqual(results.map(({ changed, rebuilt }) => [changed.appearance, rebuilt.appearance]),
    expected.map((appearance) => [appearance, appearance]));
  for (const { changed, rebuilt } of results) {
    assert.deepEqual(changed, rebuilt);
    assert.deepEqual(changed.car, before.car);
    assert.deepEqual(changed.outlines, before.outlines);
    assert.deepEqual(changed.deck, before.deck);
  }
  assert.deepEqual(results.map(({ changed }) => changed.errors.map(({ segments }) => segments.slice(-2))), [
    [], [], [], [], [], [], [["element", "metallic"]], [],
  ]);
  assert.deepEqual(results.slice(0, 4).map(({ changed }) => changed.name), ["wood", "deck", "deck", "deck"]);
  assert.notEqual(results[4]!.changed.name, "concrete");
  assert.notEqual(results[5]!.changed.name, "concrete");
  assert.deepEqual(results[7]!.changed, before);
});

test("turns the platform with the track and measures its gap from the serving car", () => {
  using compiler = new AutoMovieCompiler();
  const frame = (x: number, y: number, z: number) => ({ xyz: [x, y, z], xyzw: [0, 0, 0, 1] }) as const;
  const car = {
    ...plainBox([2, 1, 2]),
    sites: {
      running: { frame: frame(0, -0.5, 0.25), surface: { type: "point" } },
      door: { frame: frame(1, 0.5, 0.25), surface: { type: "point" } },
    },
  } as const;
  const read = (owner: AutoMovieCompiler, turn: boolean, gap: number, width: number, supplied: boolean) => {
    const space = AutoMovieEnvironmentRide.trackedRideSpace({
      id: "ride",
      path: { points: [{ x: 0, y: 0, z: 0 }, turn ? { x: 10, y: 0, z: 0 } : { x: 0, y: 0, z: 10 }], join: "straight" },
      rail: { gauge: 1.2, width: 0.1, height: 0.12 },
      cars: [{ id: "car", part: car, running: "running", rest: 1 }],
      platform: supplied ? {
        part: { ...plainBox([3, 0.2, width]), ports: { edge: { frame: frame(0, 0.1, -width / 2), accepts: "base" } } },
        gap,
      } : { width, length: 3, thickness: 0.2, gap },
      stations: [
        { id: "dock", at: 4, car: "car", boarding: "door", edge: "edge", side: "+x" },
        { id: "fixed", frame: frame(9, 0, 0) },
      ],
    });
    const result = owner.environment.compile({ type: "environment", id: "park", entries: [], space });
    assert.ok(result.success, JSON.stringify(!result.success && result.errors));
    const at = (name: string) => result.value.placements.find(({ path }) => path[0] === name)!.frame.position;
    assert.deepEqual(at("stops/fixed"), { x: 9, y: 0, z: 0 });
    return at("stops/dock");
  };
  for (const [turn, gap, width, x, z] of [
    [false, 0.1, 2, 2.1, 4], [true, 0.1, 2, 4, -2.1], [true, 0.3, 2, 4, -2.3],
    [true, 0.3, 4, 4, -3.3], [false, 0.1, 2, 2.1, 4],
  ] as const) {
    using fresh = new AutoMovieCompiler();
    for (const supplied of [true, false]) {
      const point = read(compiler, turn, gap, width, supplied);
      assert.ok(Math.hypot(point.x - x, point.y - 0.9, point.z - z) < 0.0005, JSON.stringify(point));
      assert.deepEqual(point, read(fresh, turn, gap, width, supplied));
    }
  }
});

test("replaces a supplied waiting deck without changing the rolling stock", () => {
  using compiler = new AutoMovieCompiler();
  const read = (width: number) => {
    const space = AutoMovieEnvironmentRide.trackedRideSpace({
      id: "ride",
      path: { points: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 20 }], join: "straight" },
      rail: { gauge: 1.2, width: 0.1, height: 0.12 },
      cars: [{ id: "car", part: plainBox([1, 1, 2]), rest: 4 }],
      platform: { part: plainBox([width, 0.2, 4]) },
      stations: [
        { id: "dock", at: 4, frame: { xyz: [3, 0, 4], xyzw: [0, 0, 0, 1] } },
        { id: "exit", frame: { xyz: [-4, 0, 14], xyzw: [0, 0, 0, 1] } },
      ],
    });
    const result = compiler.environment.compile({ type: "environment", id: "park", entries: [], space });
    assert.ok(result.success, JSON.stringify(!result.success && result.errors));
    const bounds = (id: string) => result.value.placements.find(({ path }) => path[0] === id)!.bounds!;
    return { dock: bounds("stops/dock"), exit: bounds("stops/exit"), car: bounds("car") };
  };
  const before = read(2);
  const after = read(3);
  assert.equal(before.dock.min.x, 2);
  assert.equal(after.dock.min.x, 1.5);
  assert.equal(before.exit.max.x, -3);
  assert.equal(after.exit.max.x, -2.5);
  assert.deepEqual(before.car, after.car);
  assert.deepEqual(read(2), before);
});

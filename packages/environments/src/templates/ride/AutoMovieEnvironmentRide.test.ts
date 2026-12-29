import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieEnvironmentRide } from "../../index";
import { plainBox } from "../../internal/test/place-changes/plainBox";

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

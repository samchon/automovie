import { AutoMovieCompiler } from "@automovie/compiler";
import { nclose } from "@automovie/config";
import type { IAutoMovieEnvironmentAnchor } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieEnvironmentSpine, AutoMovieEnvironmentStations } from "../../index";
import { plainBox } from "../../internal/test/place-changes/plainBox";

test("binds stations to the focus in each repeated cell", () => {
  using compiler = new AutoMovieCompiler();
  const sites = {
    approach: { x: 0, y: 0, z: -0.7 },
    use: { x: 0, y: 0.4, z: 0 },
    leave: { x: 0.5, y: 0, z: -0.7 },
    clearArea: { width: 0.5, depth: 0.5, height: 1.8, offset: { x: 0, y: 0.9, z: -0.7 } },
  };
  const cell = AutoMovieEnvironmentStations.around({
    id: "lounge", room: { type: "size", width: 6, depth: 6 }, sites,
    focus: { id: "table", model: plainBox([1, 0.7, 1]), relation: { type: "at", at: { x: 0, z: 0 } } },
    stations: { id: "seat", model: plainBox([0.4, 0.4, 0.4]), relation: { keys: ["a", "b"], gap: 0.6 } },
  });
  assert.deepEqual(cell.stations, ["a", "b"].map((id) => ({
    ...sites, id, anchor: ["lounge", "seat", id], focus: ["lounge", "table"],
  })));
  const result = compiler.environment.compile({
    type: "environment", id: "train", entries: [],
    space: AutoMovieEnvironmentSpine.compose({
      id: "line", cells: { name: "car", keys: ["first", "last"], space: cell },
      spacing: 7, course: { points: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 12 }] },
    }),
  });
  assert.ok(result.success, JSON.stringify(!result.success && result.errors));
  const paths = result.value.placements.map(({ path }) => path.join("/")).sort();
  assert.deepEqual(paths, ["first", "last"].flatMap((car) =>
    ["seat/a", "seat/b", "table"].map((item) => "car/" + car + "/lounge/" + item),
  ));
  const anchor = (path: IAutoMovieEnvironmentAnchor["path"]) => {
    const site = compiler.environment.anchor({ environment: result.value, path });
    assert.ok(site.success, JSON.stringify(!site.success && site.errors));
    return site.value.frame.position;
  };
  for (const [car, z] of [["first", 0], ["last", 7]] as const) {
    const table = anchor(["car", car, "lounge", "table"]);
    assert.ok(nclose(table.z, z, 0.0005));
    for (const key of ["a", "b"]) {
      const seat = anchor(["car", car, "lounge", "seat", key]);
      const use = anchor(["car", car, key, "use"]);
      const approach = anchor(["car", car, key, "approach"]);
      const leave = anchor(["car", car, key, "leave"]);
      assert.ok(nclose(use.x, seat.x, 0.0005) && nclose(use.z, seat.z, 0.0005));
      assert.ok(nclose(use.y - seat.y, 0.4, 0.0005));
      // Approach from behind the seat and leave half a metre to its right.
      const dx = table.x - seat.x;
      const dz = table.z - seat.z;
      const distance = Math.sqrt(dx * dx + dz * dz);
      assert.ok(nclose(approach.x - seat.x, -0.7 * dx / distance, 0.0005));
      assert.ok(nclose(approach.z - seat.z, -0.7 * dz / distance, 0.0005));
      assert.ok(nclose(leave.x - approach.x, 0.5 * dz / distance, 0.0005));
      assert.ok(nclose(leave.z - approach.z, -0.5 * dx / distance, 0.0005));
    }
  }
});

test("reports a missing layout anchor and retains the other station", () => {
  using compiler = new AutoMovieCompiler();
  const cell = AutoMovieEnvironmentStations.around({
    id: "suite", room: { type: "size", width: 8, depth: 8 },
    focus: { id: "desk", model: plainBox([1.2, 0.8, 0.6]), relation: { type: "at", at: { x: 0, z: 0 } } },
    stations: { id: "chair", model: plainBox([0.4, 0.4, 0.4]), relation: { keys: ["a", "b"], gap: 1 } },
    sites: { use: { x: 0, y: 0.3, z: 0 } },
  });
  const office = { type: "environment", id: "office", entries: [], space: cell } as const;
  const result = compiler.environment.compile({
    ...office,
    space: {
      ...cell,
      stations: [
        { ...cell.stations![0]!, anchor: ["suite", "chair", "absent"] },
        cell.stations![1]!,
      ],
    },
  });
  assert.equal(result.success, false);
  assert.equal(result.errors.length, 1, JSON.stringify(result.errors));
  assert.match(result.errors[0]!.reason, /suite\/chair\/absent/);
  assert.deepEqual(result.errors[0]!.segments.slice(-3), ["stations", "a", "anchor"]);
  assert.ok(result.value);
  assert.equal(result.value.placements.length, 3);

  using fresh = new AutoMovieCompiler();
  const sound = fresh.environment.compile(office);
  assert.ok(sound.success, JSON.stringify(!sound.success && sound.errors));
  assert.deepEqual(result.warnings ?? [], sound.warnings ?? []);
  assert.deepEqual(
    result.value.placements.map(({ path, frame }) => ({ path, frame })),
    sound.value.placements.map(({ path, frame }) => ({ path, frame })),
  );
  const repaired = compiler.environment.compile(office);
  assert.ok(repaired.success, JSON.stringify(!repaired.success && repaired.errors));
  const restored = compiler.environment.anchors(repaired.value);
  const all = fresh.environment.anchors(sound.value);
  assert.ok(restored.success && all.success);
  assert.deepEqual(restored.value, all.value);
  assert.ok(all.value.some(({ path }) => path.join("/") === "a/use"));

  const kept = compiler.environment.anchors(result.value);
  assert.ok(kept.success);
  assert.ok(kept.value.some(({ path }) => path.join("/") === "b/use"));
  assert.deepEqual(kept.value, all.value.filter(({ path }) => path[0] !== "a"));
});

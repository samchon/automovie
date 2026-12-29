import { AutoMovieCompiler } from "@automovie/compiler";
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
  for (const car of ["first", "last"])
    for (const station of cell.stations!) {
      for (const path of [station.anchor, ["lounge", "table"]])
        assert.ok(result.value.placements.some((p) => p.path.join("/") === ["car", car, ...path].join("/")));
    }
});

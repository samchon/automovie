import { AutoMovieCompiler } from "@automovie/compiler";
import { nclose } from "@automovie/config";
import type { IAutoMovieEnvironmentRoof } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieEnvironmentBuilding } from "../index";

test("declares roofs and open storeys and keeps the house after a bad roof", () => {
  using compiler = new AutoMovieCompiler();
  const outline = { type: "rectangle", x: 0, z: 0, width: 8, depth: 6 } as const;
  const roof = {
    id: "ridge", thickness: 0.2, outline,
    slopes: { "-x": 0.7002075382097097, "+x": 0.7002075382097097 },
  };
  const build = (roofs: readonly IAutoMovieEnvironmentRoof[], open: boolean) =>
    compiler.environment.compile({
      type: "environment", id: "house",
      entries: [{
        type: "place", id: "hall",
        content: AutoMovieEnvironmentBuilding.building({
          wallThickness: 0.2, slabThickness: 0.1, finish: { color: "#dbbc96", roughness: 0.5 },
          levels: [{ id: "floor", rooms: [{ id: "nave", outline }], height: 2.9, open }],
          roofs,
        }),
      }],
    });
  const gable = build([roof], false);
  assert.ok(gable.success, JSON.stringify(!gable.success && gable.errors));
  const slopes = gable.value.placements.filter(({ path }) => path[1] === "roofs");
  const high = Math.max(...slopes.map(({ bounds }) => bounds!.max.y));
  assert.ok(nclose(high - 3 - roof.thickness, 2.8008, 0.0001));
  const open = build([], true);
  assert.ok(open.success);
  assert.equal(open.value.placements.some(({ path }) => path[1] === "roofs"), false);
  assert.ok(open.value.placements.length < build([], false).value!.placements.length);
  const bad = build([{ ...roof, slopes: { unknown: 1 } }], false);
  assert.equal(bad.success, false);
  assert.ok(bad.errors.some(({ path }) => path.includes("ridge")));
  assert.ok(bad.value?.placements.some(({ path }) => path[1] === "floor"));
  const restored = build([roof], false);
  assert.ok(restored.success);
  assert.deepEqual(restored.value.placements, gable.value.placements);
});

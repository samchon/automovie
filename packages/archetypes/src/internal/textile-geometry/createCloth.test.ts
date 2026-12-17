import { AutoMovieCoreTransform } from "@automovie/core";
import type { IAutoMovieAffordance } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { createCloth } from "./createCloth";
import { archetypeExtent } from "../test/archetypes/archetypeExtent";
import { requireArchetypeFixture } from "../seeded-parameters/requireArchetypeFixture";

function near(actual: number | undefined, expected: number, label: string): void {
  assert.ok(actual !== undefined && Math.abs(actual - expected) < 1e-9, `${label}: ${actual} is not ${expected}`);
}

test("lays a towel flat on the floor, a pinch grip on each corner of its top face", (): void => {
  const towel = requireArchetypeFixture(createCloth({ model: "towel" }));
  const across = archetypeExtent(towel, "x");
  const up = archetypeExtent(towel, "y");
  const along = archetypeExtent(towel, "z");
  near(up.low, 0, "on the floor");
  for (const [id, x, z] of [
    ["frontLeftCorner", across.high, along.high],
    ["frontRightCorner", across.low, along.high],
    ["backLeftCorner", across.high, along.low],
    ["backRightCorner", across.low, along.low],
  ] as const) {
    const corner: IAutoMovieAffordance = towel.affordance(id);
    assert.deepEqual([corner.kind, corner.grip], ["handle", "precision"]);
    near(corner.frame.translation.x, x, `${id} side`);
    near(corner.frame.translation.y, up.high, `${id} top`);
    near(corner.frame.translation.z, z, `${id} end`);
    near(AutoMovieCoreTransform.axis(corner.frame, "y").y, 1, `${id} +Y`);
  }
});

test("hangs a flag's panel from its staff's top, the fly out along +X, the clear staff below it a power grip", (): void => {
  const flag = requireArchetypeFixture(createCloth({ model: "flag" }));
  const hoist = archetypeExtent(flag, "y", ["panel"]);
  const staff = archetypeExtent(flag, "y", ["staff"]);
  near(hoist.high, staff.high, "panel at the staff's top");
  near(archetypeExtent(flag, "x", ["panel"]).low, archetypeExtent(flag, "x", ["staff"]).high, "panel beside the staff");
  const grip: IAutoMovieAffordance = flag.affordance("grip");
  assert.deepEqual([grip.kind, grip.grip, grip.symmetry], ["handle", "power", "round"]);
  near(grip.length, hoist.low - staff.low, "clear staff");
  near(AutoMovieCoreTransform.axis(grip.frame, "x").y, 1, "grip up the staff");
});

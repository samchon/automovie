import { vclose } from "@automovie/config";
import assert from "node:assert/strict";
import { test } from "vitest";
import { AutoMovieCoreQuaternion } from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { requireArchetypeFixture } from "../seeded-parameters/requireArchetypeFixture";
import { archetypeExtent } from "../test/archetypes/archetypeExtent";
import { createTrayArchetype } from "./createTrayArchetype";

/** The floor's and walls' 12 mm board. */
const WALL: number = 0.012;

/** The handle bar's 120 mm hand clearance over the rim, and its 25 mm bar. */
const CLEARANCE: number = 0.12;
const BAR: number = 0.025;

function near(actual: IAutoMovieVector3, expected: IAutoMovieVector3): void {
  assert.ok(vclose(actual, expected, 1e-12), `${JSON.stringify(actual)} is not ${JSON.stringify(expected)}`);
}

test("builds IKEA's SMULA tray whole: 520 by 350 mm outside, 30 mm tall", (): void => {
  const tray = requireArchetypeFixture(createTrayArchetype({ kind: "tray", model: "smula" }, 4));
  for (const [axis, low, high] of [
    ["x", -0.26, 0.26],
    ["y", 0, 0.03],
    ["z", -0.175, 0.175],
  ] satisfies ["x" | "y" | "z", number, number][]) {
    const extent = archetypeExtent(tray, axis);
    assert.ok(Math.abs(extent.low - low) <= 1e-12 && Math.abs(extent.high - high) <= 1e-12, axis);
  }
});

test("closes four walls on the floor and opens the inside a board in from each wall", (): void => {
  for (const params of [
    { kind: "tray", model: "smorling" },
    { kind: "basket", model: "risatorp42" },
  ] as const) {
    const tray = requireArchetypeFixture(createTrayArchetype(params, 1));
    const { height = NaN } = tray.dimensions;
    const floor = archetypeExtent(tray, "y", ["floor"]);
    assert.ok(Math.abs(floor.size - WALL) <= 1e-12);
    for (const wall of ["wallFront", "wallBack", "wallLeft", "wallRight"]) {
      const y = archetypeExtent(tray, "y", [wall]);
      assert.ok(Math.abs(y.low - WALL) <= 1e-12 && Math.abs(y.high - height) <= 1e-12, `${wall} stands on the floor`);
    }
    const front = archetypeExtent(tray, "z", ["wallFront"]);
    const left = archetypeExtent(tray, "x", ["wallLeft"]);
    const inside = tray.affordance("inside");
    assert.ok(Math.abs(inside.frame.translation.y - floor.high) <= 1e-12, "the inside is the floor's top");
    assert.ok(Math.abs((inside.depth ?? 0) - 2 * front.low) <= 1e-12, "between the front and back walls");
    assert.ok(Math.abs((inside.width ?? 0) - 2 * left.low) <= 1e-12, "between the side walls");
  }
});

test("raises the handle bar 120 mm over the rim, front wall to back wall", (): void => {
  for (const model of ["risatorp25", "risatorp42"] as const) {
    const basket = requireArchetypeFixture(createTrayArchetype({ kind: "basket", model }, 2));
    const rim: number = archetypeExtent(basket, "y", ["wallFront"]).high;
    const front = archetypeExtent(basket, "z", ["wallFront"]);
    const back = archetypeExtent(basket, "z", ["wallBack"]);
    const handle = basket.affordance("handle");
    near(handle.frame.translation, { x: 0, y: rim + CLEARANCE, z: 0 });
    near(AutoMovieCoreQuaternion.rotateVector(handle.frame.rotation, { x: 1, y: 0, z: 0 }), { x: 0, y: 0, z: 1 });
    assert.equal(handle.aperture, BAR);
    const frontPost = archetypeExtent(basket, "z", ["frontPost"]);
    const backPost = archetypeExtent(basket, "z", ["backPost"]);
    assert.ok(Math.abs((frontPost.low + frontPost.high) / 2 - (front.low + front.high) / 2) <= 1e-12, "the front post rises from the front wall");
    assert.ok(Math.abs((backPost.low + backPost.high) / 2 - (back.low + back.high) / 2) <= 1e-12, "the back post rises from the back wall");
    assert.ok(Math.abs((handle.length ?? 0) - (frontPost.low - backPost.high)) <= 1e-12, "the hand closes on the clear bar between the posts");
    for (const post of ["frontPost", "backPost"]) {
      const y = archetypeExtent(basket, "y", [post]);
      assert.ok(y.low <= rim + 1e-12 && y.high >= rim + CLEARANCE - 1e-12, `${post} spans rim to bar`);
    }
  }
});

test("hooks both hands over the short end walls at their mid-height, facing out", (): void => {
  for (const model of ["smorling", "grilltider", "smula"] as const) {
    const tray = requireArchetypeFixture(createTrayArchetype({ kind: "tray", model }, 0));
    for (const [id, wall, sign] of [
      ["leftHandle", "wallLeft", 1],
      ["rightHandle", "wallRight", -1],
    ] satisfies ["leftHandle" | "rightHandle", string, number][]) {
      const x = archetypeExtent(tray, "x", [wall]);
      const y = archetypeExtent(tray, "y", [wall]);
      const handle = tray.affordance(id);
      near(handle.frame.translation, { x: (x.low + x.high) / 2, y: (y.low + y.high) / 2, z: 0 });
      near(AutoMovieCoreQuaternion.rotateVector(handle.frame.rotation, { x: 0, y: 1, z: 0 }), { x: sign, y: 0, z: 0 });
      assert.ok(Math.abs((handle.aperture ?? 0) - x.size) <= 1e-12, "the hook closes over the wall's thickness");
    }
  }
});

test("carries the tray on a flat hand under the floor's centre and stands a glass on the floor's top there", (): void => {
  const tray = requireArchetypeFixture(createTrayArchetype({ kind: "tray", model: "smula" }, 6));
  const floor = archetypeExtent(tray, "y", ["floor"]);
  const palm = tray.affordance("palm");
  near(palm.frame.translation, { x: 0, y: floor.low, z: 0 });
  near(AutoMovieCoreQuaternion.rotateVector(palm.frame.rotation, { x: 0, y: 1, z: 0 }), { x: 0, y: -1, z: 0 });
  near(tray.affordance("rest").frame.translation, { x: 0, y: floor.high, z: 0 });
});

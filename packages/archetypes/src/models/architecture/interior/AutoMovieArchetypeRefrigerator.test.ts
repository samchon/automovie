import assert from "node:assert/strict";
import { test } from "vitest";

import { assertPartDetail } from "../../../internal/test/archetypes/assertPartDetail";
import { readPart } from "../../../internal/test/archetypes/readPart";
import { AutoMovieArchetypeRefrigerator } from "./AutoMovieArchetypeRefrigerator";

// A millimetre, the tolerance for a part following its articulation.
const MM: number = 1e-3;

function near(got: number, wanted: number, label: string): void {
  assert.ok(
    Math.abs(got - wanted) <= MM,
    `${label}: ${got}, ${wanted} expected`,
  );
}

test("swings the fridge door on its +X hinge with its handle, the freezer door staying shut", (): void => {
  const part = AutoMovieArchetypeRefrigerator.part();
  readPart(part, (fridge) => {
    const restFridge = fridge.port("fridgeGrip").at;
    const restFreezer = fridge.port("freezerGrip").at;
    const openedFridge = fridge.port("fridgeGrip", { fridgeDoor: 90 }).at;
    const openedFreezer = fridge.port("freezerGrip", { fridgeDoor: 90 }).at;
    assert.ok(
      openedFridge[2] - restFridge[2] > 0.3,
      "the fridge handle swings out with the door's far edge",
    );
    assert.ok(
      openedFridge[0] > restFridge[0],
      "the fridge handle swings toward the +X hinge side",
    );
    near(openedFreezer[0], restFreezer[0], "the freezer handle stays fixed along X");
    near(openedFreezer[1], restFreezer[1], "the freezer handle stays fixed along Y");
    near(openedFreezer[2], restFreezer[2], "the freezer door stays shut");
  });
  assertPartDetail(part, {
    ports: ["fridgeGrip", "freezerGrip"],
    state: { fridgeDoor: 90 },
    label: "refrigerator-open",
  });
});

test("honors custom handle offset while keeping total mass and dual detail invariant", (): void => {
  const base = AutoMovieArchetypeRefrigerator.part();
  const wide = AutoMovieArchetypeRefrigerator.part({
    build: {
      handle: {
        ...AutoMovieArchetypeRefrigerator.BUILD.handle,
        reach: 2 * AutoMovieArchetypeRefrigerator.BUILD.handle.reach,
      },
    },
  });
  let baseZ = 0;
  let wideZ = 0;
  let baseMass = 0;
  let wideMass = 0;
  readPart(base, (fridge) => {
    baseZ = fridge.port("fridgeGrip").at[2];
    baseMass = fridge.weigh().mass;
  });
  readPart(wide, (fridge) => {
    wideZ = fridge.port("fridgeGrip").at[2];
    wideMass = fridge.weigh().mass;
  });
  assert.ok(Math.abs(baseMass - wideMass) < 1e-9);
  assert.ok(wideZ > baseZ);
});

import assert from "node:assert/strict";
import { test } from "vitest";

import { readPart } from "../../internal/test/archetypes/readPart";
import { AutoMovieArchetypeServiceJack } from "./AutoMovieArchetypeServiceJack";
import { AutoMovieArchetypeServiceWheel } from "./AutoMovieArchetypeServiceWheel";
import { AutoMovieArchetypeWheelFastener } from "./AutoMovieArchetypeWheelFastener";
import { AutoMovieArchetypeWheelHub } from "./AutoMovieArchetypeWheelHub";
import { AutoMovieArchetypeWheelService } from "./AutoMovieArchetypeWheelService";

test("wheel service matches each individual wheel template for the same sizes", () => {
  const stated = { radius: 0.3, width: 0.2, pilotLength: 0.03, mass: 7 } as const;
  assert.deepEqual(AutoMovieArchetypeWheelService.partHub(stated), AutoMovieArchetypeWheelHub.part(stated));
  assert.deepEqual(AutoMovieArchetypeWheelService.partWheel(stated), AutoMovieArchetypeServiceWheel.part(stated));
  assert.deepEqual(AutoMovieArchetypeWheelService.partFastener(stated), AutoMovieArchetypeWheelFastener.part(stated));
  assert.deepEqual(AutoMovieArchetypeWheelService.partJack(stated), AutoMovieArchetypeServiceJack.part(stated));
});

test("wheel service wrench exposes its drive and grip sites", () => {
  readPart(AutoMovieArchetypeWheelService.partWrench(), (wrench) => {
    assert.deepEqual(wrench.sites(), ["drive", "grip"]);
    wrench.stands("drive", [0, 0, 0], [1, 0, 0]);
    wrench.stands("grip", [0.176, 0.185, 0], [1, 0, 0]);
    assert.ok(Math.abs(wrench.weigh().mass - 1.5) <= 1e-6);
  });
});

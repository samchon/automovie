import assert from "node:assert/strict";
import { test } from "vitest";

import { readPart } from "../../internal/test/archetypes/readPart";
import { AutoMovieArchetypeGarmentStorage } from "./AutoMovieArchetypeGarmentStorage";

test("garment storage hanger exposes hook, shoulders and trouser bar", (): void =>
  readPart(AutoMovieArchetypeGarmentStorage.part(), (hanger) => {
    assert.deepEqual(hanger.sites(), ["hook", "leftShoulder", "rightShoulder", "trouserBar"]);
    assert.ok(Math.abs(hanger.weigh().mass - 0.13) <= 1e-9);
    hanger.stands("hook", [0, 0.226, 0], [0, -1, 0]);
    hanger.stands("trouserBar", [0, 0.006, 0], [0, 1, 0]);
  }));

test("garment storage rack carries a rail, posts and feet", (): void =>
  readPart(AutoMovieArchetypeGarmentStorage.part({ kind: "garmentRack" }), (rack) => {
    assert.deepEqual(rack.sites(), ["leftPost", "rail", "rightPost"]);
    rack.stands("rail", [0, 1.584, 0], [0, 1, 0]);
    assert.ok(Math.abs(rack.weigh().mass - 5) <= 1e-9);
  }));

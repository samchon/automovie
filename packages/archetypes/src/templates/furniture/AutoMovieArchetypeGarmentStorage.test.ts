import assert from "node:assert/strict";
import { test } from "vitest";

import { readPart } from "../../internal/test/archetypes/readPart";
import { refusePart } from "../../internal/test/archetypes/refusePart";
import { AutoMovieArchetypeGarmentStorage } from "./AutoMovieArchetypeGarmentStorage";

test("hangs a clothes hanger by the inside of its hook over its bar", (): void =>
  readPart(AutoMovieArchetypeGarmentStorage.part(), (hanger) => {
    assert.ok(Math.abs(hanger.weigh().mass - 0.13) <= 1e-9);
    assert.deepEqual(hanger.sites(), ["hook", "leftShoulder", "rightShoulder", "trouserBar"]);
    // Under the wire of 4 mm at the top of the curl.
    hanger.stands("hook", [0, 0.226, 0], [0, -1, 0]);
    hanger.stands("trouserBar", [0, 0.006, 0], [0, 1, 0]);
    // The arm falls from 0.13 m to 6 mm, and by 0.24 to 0.46 of that between 0.4 and 0.6 of its
    // 0.22 m. Its section there is 17.082 mm tall.
    const run = 0.2 * 0.22;
    const fall = 0.22 * 0.124;
    const [sine, cosine] = [fall / Math.hypot(run, fall), run / Math.hypot(run, fall)];
    const [x, y] = [0.11 + 0.008541 * sine, 0.13 - 0.35 * 0.124 + 0.008541 * cosine];
    hanger.stands("leftShoulder", [x, y, 0], [sine, cosine, 0]);
    hanger.stands("rightShoulder", [-x, y, 0], [-sine, cosine, 0]);
  }));

test("carries hangers on the rail between the posts of a garment rack", (): void =>
  readPart(AutoMovieArchetypeGarmentStorage.part({ kind: "garmentRack" }), (rack) => {
    assert.ok(Math.abs(rack.weigh().mass - 5) <= 1e-9);
    assert.deepEqual(rack.sites(), ["leftPost", "rail", "rightPost"]);
    rack.stands("rail", [0, 1.584, 0], [0, 1, 0]);
    rack.stands("leftPost", [0.584, 0.8, 0], [0, 0, 1]);
    rack.stands("rightPost", [-0.584, 0.8, 0], [0, 0, 1]);
  }));

test("refuses a hanger narrower than the tips of its arms", (): void =>
  refusePart(AutoMovieArchetypeGarmentStorage.part({ width: 0.02 }), /heights must increase/));

test("the chosen hanger span supports both shoulders irrespective of its reach", () =>
  readPart(AutoMovieArchetypeGarmentStorage.part({
    width: 0.4, height: 0.25, hookHeight: 0.1,
    stock: 0.01, shoulderStock: 0.02, mass: 0.19,
    build: {
      support: 0,
      arm: [
        { out: 0, fall: 0, joint: 1, tip: 0 },
        { out: 0.3, fall: 0, joint: 1, tip: 0 },
        { out: 1, fall: 1, joint: 0, tip: 1 },
      ],
    },
  }), (hanger) => {
    hanger.stands("leftShoulder", [0.03, 0.16, 0], [0, 1, 0]);
    hanger.stands("rightShoulder", [-0.03, 0.16, 0], [0, 1, 0]);
    assert.ok(Math.abs(hanger.weigh().mass - 0.19) <= 1e-9);
  }));

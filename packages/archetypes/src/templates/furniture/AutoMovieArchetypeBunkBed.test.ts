import assert from "node:assert/strict";
import { test } from "vitest";

import { readPart } from "../../internal/test/archetypes/readPart";
import { AutoMovieArchetypeBunkBed } from "./AutoMovieArchetypeBunkBed";

test("bunk bed declares two mattresses, guards and a four rung ladder", (): void =>
  readPart(AutoMovieArchetypeBunkBed.part(), (bed) => {
    assert.ok(Math.abs(bed.weigh().mass - 55) <= 1e-9);
    assert.deepEqual(bed.sites(), [
      "frontLeftGrip", "frontRightGrip", "guardGrip", "ladderGrip", "leftSide",
      "rung0", "rung1", "rung2", "rung3", "rearLeftGrip", "rearRightGrip", "rightSide",
      "top", "upperTop",
    ].sort());
    bed.stands("top", [0, 0.35, 0], [0, 1, 0]);
    bed.stands("guardGrip", [-0.46, 1.415, 0], [-1, 0, 0]);
    bed.stands("ladderGrip", [0.47, 0.7075, 0.625], [1, 0, 0]);
  }));

test("bunk bed keeps named rungs when the rung count changes", (): void =>
  readPart(AutoMovieArchetypeBunkBed.part({ rungs: 5, mass: 60 }), (bed) => {
    assert.ok(bed.sites().includes("rung4"));
    assert.ok(Math.abs(bed.weigh().mass - 60) <= 1e-9);
  }));

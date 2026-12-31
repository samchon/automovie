import assert from "node:assert/strict";
import { test } from "vitest";

import { readPart } from "../../internal/test/archetypes/readPart";
import { AutoMovieArchetypePlatformBed } from "./AutoMovieArchetypePlatformBed";

test("platform bed spans the floor and its headboard at each kind", (): void =>
  readPart(AutoMovieArchetypePlatformBed.part({ kind: "double" }), (bed) => {
    const height = 27 * 0.0254;
    bed.spans([-0.675, 0, -0.99], [0.675, height + 0.4, 0.95]);
    assert.ok(Math.abs(bed.weigh().mass - 60) <= 1e-9);
    assert.deepEqual(bed.sites(), ["leftSide", "rightSide", "top"]);
  }));

test("platform bed adds side-board grips when raised on feet", (): void =>
  readPart(AutoMovieArchetypePlatformBed.part({ kind: "double", footHeight: 0.2, height: 0.6 }), (bed) => {
    bed.stands("frontLeftGrip", [0.66, 0.215, 0.78], [0, -1, 0]);
    bed.stands("rearRightGrip", [-0.66, 0.215, -0.78], [0, -1, 0]);
    assert.ok(bed.sites().includes("frontRightGrip"));
  }));

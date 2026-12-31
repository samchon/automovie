import assert from "node:assert/strict";
import { test } from "vitest";

import { assertPartDetail } from "../../internal/test/archetypes/assertPartDetail";
import { readPart } from "../../internal/test/archetypes/readPart";
import { refusePart } from "../../internal/test/archetypes/refusePart";
import { AutoMovieArchetypePlatformBed } from "./AutoMovieArchetypePlatformBed";

const INCH = 0.0254;
const SIDES = ["leftSide", "rightSide", "top"];

test("stands a platform bed of either kind flat on the floor", (): void => {
  // The middle of a bed 18 to 36 in high.
  const height = 27 * INCH;
  for (const [kind, half, mass] of [
    ["single", 0.45, 40],
    ["double", 0.675, 60],
  ] as const)
    readPart(AutoMovieArchetypePlatformBed.part({ kind }), (bed) => {
      bed.spans([-half, 0, -0.99], [half, height + 0.4, 0.95]);
      assert.ok(Math.abs(bed.weigh().mass - mass) <= 1e-9);
      assert.deepEqual(bed.sites(), SIDES);
      bed.stands("top", [0, height, 0], [0, 1, 0]);
      bed.stands("leftSide", [half, height, 0]);
      bed.stands("rightSide", [-half, height, 0]);
    });
});

test("lifts a platform bed on feet by the boards along its sides", (): void =>
  readPart(AutoMovieArchetypePlatformBed.part({ kind: "double", footHeight: 0.2, height: 0.6 }), (bed) => {
    assert.deepEqual(
      bed.sites(),
      [...SIDES, "frontLeftGrip", "frontRightGrip", "rearLeftGrip", "rearRightGrip"].sort(),
    );
    // Half way through a board of 3 cm, 17 cm in from either end.
    bed.stands("frontLeftGrip", [0.66, 0.215, 0.78], [0, -1, 0]);
    bed.stands("rearRightGrip", [-0.66, 0.215, -0.78], [0, -1, 0]);
    assert.ok(Math.abs(bed.weigh().mass - 60) <= 1e-9);
  }));

test("refuses a platform bed no higher than its mattress", (): void =>
  refusePart(AutoMovieArchetypePlatformBed.part({ height: 0.2 }), /positive/));

test("accepts mattress squeeze yields on a platform bed and preserves low/high detail", (): void => {
  const part = AutoMovieArchetypePlatformBed.part({
    kind: "double",
    squeeze: {
      type: "squeeze",
      area: 0.0323,
      readings: [
        { load: 130, depth: 0.05 },
        { load: 260, depth: 0.1 },
      ],
      greatest: 0.14,
      source: "ISO 2439 medium-firm polyurethane foam mattress indentation reading.",
    },
  });
  readPart(part, (bed) => {
    assert.ok(Math.abs(bed.weigh().mass - 60) <= 1e-9);
    assert.deepEqual(bed.sites(), SIDES);
  });
  assertPartDetail(part, { label: "platform-bed-squeezed" });
});

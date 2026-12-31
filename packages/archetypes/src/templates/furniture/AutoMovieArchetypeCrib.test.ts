import assert from "node:assert/strict";
import { test } from "vitest";

import { readPart } from "../../internal/test/archetypes/readPart";
import { refusePart } from "../../internal/test/archetypes/refusePart";
import { AutoMovieArchetypeCrib } from "./AutoMovieArchetypeCrib";

const INCH = 0.0254;

test("stands a crib of the ruled interior from its least to its greatest", (): void => {
  for (const [params, wide, long] of [
    [{}, 28, 52.375],
    [{ width: 27.375 * INCH, length: 51.75 * INCH }, 27.375, 51.75],
    [{ width: 28.625 * INCH, length: 53 * INCH }, 28.625, 53],
  ] as const)
    readPart(AutoMovieArchetypeCrib.part(params), (crib) => {
      const x = 0.5 * wide * INCH;
      const z = 0.5 * long * INCH;
      const height = 35 * INCH;
      // The support lies 26 in under the rail.
      const support = 9 * INCH;
      crib.spans([-x - 0.05, 0, -z - 0.05], [x + 0.05, height, z + 0.05]);
      crib.stands("top", [0, support + 6 * INCH, 0], [0, 1, 0]);
      crib.stands("leftRailGrip", [x + 0.015, height - 0.015, 0], [1, 0, 0]);
      crib.stands("rightRailGrip", [-x - 0.015, height - 0.015, 0], [-1, 0, 0]);
      crib.stands("frontLeftGrip", [x + 0.015, support - 0.01, z - 0.1], [0, -1, 0]);
      crib.stands("rearRightGrip", [-x - 0.015, support - 0.01, 0.1 - z], [0, -1, 0]);
    });
});

test("weighs a crib with its slats and publishes its grips", (): void =>
  readPart(AutoMovieArchetypeCrib.part({ sideSlats: 15 }), (crib) => {
    assert.ok(Math.abs(crib.weigh().mass - 25) <= 1e-9);
    assert.deepEqual(crib.sites(), [
      "frontLeftGrip",
      "frontRightGrip",
      "leftRailGrip",
      "rearLeftGrip",
      "rearRightGrip",
      "rightRailGrip",
      "top",
    ]);
  }));

test("refuses a crib whose rail lies on its support", (): void =>
  refusePart(AutoMovieArchetypeCrib.part({ rail: 0.02 }), /heights must increase/));

test("forwards mattress squeeze yield to the crib mattress", (): void => {
  const squeeze = {
    type: "squeeze" as const,
    area: 0.01,
    readings: [{ load: 40, depth: 0.015 }],
    greatest: 0.015,
    source: "Mattress indentation test fixture.",
  };
  const leaf = AutoMovieArchetypeCrib.part({ squeeze }).uses["body-mattress"]!.part;
  assert.ok(leaf.type === "leaf");
  assert.deepEqual(leaf.yields, squeeze);
});

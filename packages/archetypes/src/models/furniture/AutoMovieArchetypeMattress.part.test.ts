import assert from "node:assert/strict";
import { test } from "vitest";

import { readPart } from "../../internal/test/archetypes/readPart";
import { refusePart } from "../../internal/test/archetypes/refusePart";
import { AutoMovieArchetypeMattress } from "./AutoMovieArchetypeMattress";

test("lays a mattress of either catalogue size on the floor", (): void => {
  for (const [size, half] of [
    ["single", 0.45],
    ["double", 0.675],
  ] as const)
    readPart(AutoMovieArchetypeMattress.part({ size }), (mattress) => {
      mattress.spans([-half, 0, -0.95], [half, 0.2, 0.95]);
      assert.ok(Math.abs(mattress.weigh().mass - 20) <= 1e-9);
      assert.deepEqual(mattress.sites(), ["leftSide", "rightSide", "top"]);
      mattress.stands("top", [0, 0.2, 0], [0, 1, 0]);
      mattress.stands("leftSide", [half, 0.2, 0], [0, 1, 0]);
      mattress.stands("rightSide", [-half, 0.2, 0], [0, 1, 0]);
    });
});

test("turns the foot of a mattress up as far as a hand lifts it", (): void =>
  // The section at the foot is 0.4 of 1.9 m, so half of its 0.76 m is a turn of 30 degrees.
  readPart(AutoMovieArchetypeMattress.part({ footLift: 0.38 }), (mattress) => {
    mattress.stands("frontLeftGrip", [0.2, 0, 0.9], [0, -1, 0]);
    mattress.stands("frontRightGrip", [-0.2, 0, 0.9], [0, -1, 0]);
    // The crease lies at 0.2 m up and 0.19 m toward the foot.
    const cosine: number = Math.sqrt(3) / 2;
    mattress.shifts("frontLeftGrip", { footLift: 30 }, [
      0,
      0.2 - 0.2 * cosine + 0.71 * 0.5,
      0.71 * cosine + 0.2 * 0.5 - 0.71,
    ]);
    mattress.shifts("top", { footLift: 30 }, [0, 0, 0]);
    mattress.refuses({ footLift: 30.1 }, { footLift: -0.1 });
    assert.ok(Math.abs(mattress.weigh().mass - 20) <= 1e-9);
  }));

test("refuses a mattress without a thickness", (): void =>
  refusePart(AutoMovieArchetypeMattress.part({ thickness: 0 }), /positive/));

test("a foot lift beyond the flap fails the declared reach", (): void =>
  refusePart(
    AutoMovieArchetypeMattress.part({ length: 2, footLift: 0.81 }),
    /The perpendicular offset exceeds the distance/,
  ));

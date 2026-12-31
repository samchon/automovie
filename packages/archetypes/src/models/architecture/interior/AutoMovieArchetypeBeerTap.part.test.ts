import assert from "node:assert/strict";
import { test } from "vitest";

import { readPart } from "../../../internal/test/archetypes/readPart";
import { refusePart } from "../../../internal/test/archetypes/refusePart";
import { AutoMovieArchetypeBeerTap } from "./AutoMovieArchetypeBeerTap";

const RADIAN = Math.PI / 180;
const INCH = 0.0254;

/** The axis of the head: 12 15/16 inches less half of 6 7/16 inches. */
const AXIS = (12.9375 - 3.21875) * INCH;

test("pulls each lever of a beer tower over its own faucet", (): void =>
  readPart(AutoMovieArchetypeBeerTap.part(), (tower) => {
    assert.ok(Math.abs(tower.weigh().mass - 5) <= 1e-9);
    const out = 3.21875 * INCH + 0.04403;
    for (const [side, sign] of [
      ["left", 1],
      ["right", -1],
    ] as const) {
      const x = sign * 2.75 * INCH;
      tower.stands(`${side}Mouth`, [x, AXIS - 0.04215, out], [0, -1, 0]);
      tower.stands(`${side}Tap`, [x, AXIS - 0.04215 + 0.09764, out], [0, 0, 1]);
    }
    // The top of a lever is 55.49 mm over its pivot and comes toward the person.
    tower.shifts("leftTap", { leftPull: 40 }, [
      0,
      0.05549 * (Math.cos(40 * RADIAN) - 1),
      0.05549 * Math.sin(40 * RADIAN),
    ]);
    tower.shifts("rightTap", { leftPull: 40 }, [0, 0, 0]);
    tower.shifts("leftMouth", { leftPull: 40 }, [0, 0, 0]);
    tower.refuses({ leftPull: 40.1 }, { rightPull: 40.1 }, { rightPull: -0.1 });
  }));

test("refuses a beer tower lower than its head", (): void =>
  refusePart(AutoMovieArchetypeBeerTap.part({ height: 0.1 }), /increase/));

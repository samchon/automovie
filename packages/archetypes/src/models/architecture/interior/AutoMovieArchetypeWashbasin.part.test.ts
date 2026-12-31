import assert from "node:assert/strict";
import { test } from "vitest";

import { readPart } from "../../../internal/test/archetypes/readPart";
import { refusePart } from "../../../internal/test/archetypes/refusePart";
import { AutoMovieArchetypeWashbasin } from "./AutoMovieArchetypeWashbasin";

const RADIAN = Math.PI / 180;

test("turns the lever of a washbasin over a mouth that stays above its bowl", (): void =>
  readPart(AutoMovieArchetypeWashbasin.part(), (basin) => {
    basin.spans([-0.27, 0.593, 0], [0.27, 1.0345, 0.46]);
    assert.ok(Math.abs(basin.weigh().mass - 16) <= 1e-9);
    basin.stands("edge", [0, 0.865, 0.46], [0, 1, 0]);
    basin.stands("bowl", [0, 0.865, 0.23], [0, 1, 0]);
    // The mixer stands in the middle of the 103 mm behind the bowl.
    basin.stands("mouth", [0, 0.9405, 0.159], [0, -1, 0]);
    basin.stands("leverGrip", [0, 1.0345, 0.099], [0, 1, 0]);
    for (const tap of [-50, 50])
      basin.shifts("leverGrip", { tap }, [
        0.0475 * Math.sin(tap * RADIAN),
        0,
        0.0475 * (Math.cos(tap * RADIAN) - 1),
      ]);
    basin.shifts("mouth", { tap: 50, lift: 39 }, [0, 0, 0]);
    basin.refuses({ tap: 50.1 }, { tap: -50.1 }, { lift: 39.1 }, { lift: -0.1 });
    basin.omits("pouring");
  }));

test("lets water run into a washbasin where a stream is stated", (): void =>
  readPart(AutoMovieArchetypeWashbasin.part({ stream: { flow: 1e-4, speed: 1, falls: 0.2 } }), (basin) => {
    basin.shifts("mouth", { pouring: 1 }, [0, 0, 0]);
    basin.refuses({ pouring: 1.1 });
  }));

test("refuses a washbasin with a bowl wider than itself", (): void =>
  refusePart(AutoMovieArchetypeWashbasin.part({ bowlWidth: 0.6 }), /positive/));

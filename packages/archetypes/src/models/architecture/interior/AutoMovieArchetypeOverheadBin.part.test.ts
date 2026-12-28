import assert from "node:assert/strict";
import { test } from "vitest";

import { assertPartPlay } from "../../../internal/test/archetypes/assertPartPlay";
import { readPart } from "../../../internal/test/archetypes/readPart";
import { refusePart } from "../../../internal/test/archetypes/refusePart";
import { AutoMovieArchetypeOverheadBin as OverheadBin } from "./AutoMovieArchetypeOverheadBin";

const RADIAN = Math.PI / 180;

test("lifts the door of an overhead bin with the latch on it", (): void =>
  readPart(OverheadBin.part(), (bin) => {
    // The door bulges 90 mm before the shell, and the latch stands 8 mm on it.
    bin.spans([-0.5, 1.7, -0.25], [0.5, 2.08, 0.348]);
    assert.ok(Math.abs(bin.weigh().mass - 9) <= 1e-9);
    bin.stands("latchFace", [0, 1.89, 0.348], [0, 0, 1]);
    bin.stands("mouth", [0, 1.715, 0.235], [0, 1, 0]);
    bin.stands("inside", [0, 1.715, 0], [0, 1, 0]);
    bin.shifts("latchFace", { latch: 0.005 }, [0, 0, -0.005]);
    // The pressed latch lies 190 mm under the hinge and 93 mm before it.
    const [sine, cosine] = [Math.sin(100 * RADIAN), Math.cos(100 * RADIAN)];
    bin.shifts("latchFace", { doorHinge: 100, latch: 0.005 }, [
      0,
      -0.19 * cosine + 0.093 * sine + 0.19,
      0.093 * cosine + 0.19 * sine - 0.098,
    ]);
    bin.shifts("inside", { doorHinge: 100, latch: 0.005 }, [0, 0, 0]);
    bin.refuses({ latch: 0.0051 }, { doorHinge: 100.1, latch: 0.005 });
  }));

test("holds the shut door of an overhead bin until its latch is pressed", () =>
  assertPartPlay.catchAtRest(OverheadBin.part(), "doorHinge", 45, "latch", 0.005));

test("refuses an overhead bin no deeper than its walls", (): void =>
  refusePart(OverheadBin.part({ depth: 0.02 }), /positive/));

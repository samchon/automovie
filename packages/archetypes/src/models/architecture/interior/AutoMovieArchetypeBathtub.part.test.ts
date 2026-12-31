import assert from "node:assert/strict";
import { test } from "vitest";

import { readPart } from "../../../internal/test/archetypes/readPart";
import { refusePart } from "../../../internal/test/archetypes/refusePart";
import { AutoMovieArchetypeBathtub } from "./AutoMovieArchetypeBathtub";

test("offers the rim, the floor and the back of a bath to its bather", (): void =>
  readPart(AutoMovieArchetypeBathtub.part(), (bath) => {
    // 60 by 30.25 by 14 inches.
    bath.spans([-0.762, 0, 0], [0.762, 0.3556, 0.76835]);
    assert.ok(Math.abs(bath.weigh().mass - 140.6) <= 1e-9);
    bath.stands("edge", [0, 0.3556, 0.76835], [0, 1, 0]);
    // The wall in front of the well is 138.675 mm thick.
    bath.stands("top", [0, 0.3556, 0.6990125], [0, 1, 0]);
    bath.stands("bottom", [0, 0.0756, 0.384175], [0, 1, 0]);
    bath.stands("seat", [0, 0.0756, 0.384175], [0, 1, 0]);
    bath.stands("backrest", [-0.619, 0.2156, 0.384175], [1, 0, 0]);
  }));

test("refuses a bath whose well goes below the floor", (): void =>
  refusePart(AutoMovieArchetypeBathtub.part({ wellDepth: 0.4 }), /positive/));

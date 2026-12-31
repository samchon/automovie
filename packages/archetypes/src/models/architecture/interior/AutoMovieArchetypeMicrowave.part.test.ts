import assert from "node:assert/strict";
import { test } from "vitest";

import { readPart } from "../../../internal/test/archetypes/readPart";
import { refusePart } from "../../../internal/test/archetypes/refusePart";
import { AutoMovieArchetypeMicrowave } from "./AutoMovieArchetypeMicrowave";

const KEYS = Array.from({ length: 12 }, (_, index) => `key${index + 1}Face`);

test("opens the door of a microwave beside its panel of keys", (): void =>
  readPart(AutoMovieArchetypeMicrowave.part(), (microwave) => {
    // The bar stands 3.5 cm before the door and is 7 mm thick from its axis.
    microwave.spans([-0.221, 0, 0], [0.221, 0.26, 0.387]);
    assert.ok(Math.abs(microwave.weigh().mass - 12.2) <= 1e-9);
    assert.deepEqual(microwave.sites(), ["doorGrip", "inside", "top", ...KEYS].sort());
    // The door ends 2 mm before the panel at 0.099, and the bar 2.5 cm in from there.
    microwave.stands("doorGrip", [0.072, 0.13, 0.38], [0, 0, 1]);
    // The hinge is at (-0.221, 0.345), so the bar lies 0.293 along the leaf and 0.035 before it.
    microwave.shifts("doorGrip", { door: 90 }, [-0.035 - 0.293, 0, 0.293 - 0.035]);
    microwave.shifts("inside", { door: 90 }, [0, 0, 0]);
    microwave.stands("inside", [-0.041, 0.04, 0.1725], [0, 1, 0]);
    microwave.stands("top", [0, 0.26, 0.1725], [0, 1, 0]);
    microwave.refuses({ door: 90.1 }, { door: -0.1 });
  }));

test("presses each key of a microwave alone, from the upper left", (): void =>
  readPart(AutoMovieArchetypeMicrowave.part(), (microwave) => {
    // The panel is 12.2 cm wide about 0.16.
    microwave.stands("key1Face", [0.13, 0.175, 0.347], [0, 0, 1]);
    microwave.stands("key3Face", [0.19, 0.175, 0.347]);
    microwave.stands("key12Face", [0.19, 0.085, 0.347]);
    microwave.shifts("key12Face", { key12: 0.001 }, [0, 0, -0.001]);
    microwave.shifts("key11Face", { key12: 0.001 }, [0, 0, 0]);
    microwave.refuses({ key12: 0.0011 }, { key12: -0.0001 });
  }));

test("refuses a microwave whose cavity takes the whole depth", (): void =>
  refusePart(AutoMovieArchetypeMicrowave.part({ cavityDepth: 0.33 }), /positive/));

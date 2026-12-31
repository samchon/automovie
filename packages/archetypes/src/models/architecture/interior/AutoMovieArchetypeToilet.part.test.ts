import assert from "node:assert/strict";
import { test } from "vitest";

import { readPart } from "../../../internal/test/archetypes/readPart";
import { refusePart } from "../../../internal/test/archetypes/refusePart";
import { AutoMovieArchetypeToilet } from "./AutoMovieArchetypeToilet";

const RADIAN = Math.PI / 180;

test("raises the ring of a toilet no further than its lid", (): void =>
  readPart(AutoMovieArchetypeToilet.part(), (toilet) => {
    assert.ok(Math.abs(toilet.weigh().mass - 38) <= 1e-9);
    // The middle of the range that the standard gives a seat, 430 to 485 mm.
    toilet.stands("seat", [0, 0.4575, 0.756], [0, 1, 0]);
    toilet.shifts("seat", { ring: 90 }, [0, 0.422, -0.422]);
    toilet.shifts("seat", { lid: 0 }, [0, 0, 0]);
    toilet.shifts("seat", { lid: 45, ring: 45 }, [
      0,
      0.422 * Math.SQRT1_2,
      0.422 * (Math.SQRT1_2 - 1),
    ]);
    toilet.refuses({ lid: 0, ring: 45 }, { lid: 90.1 }, { lid: -0.1 }, { ring: 90.1 });
  }));

test("presses the free end of a flush lever down", (): void =>
  readPart(AutoMovieArchetypeToilet.part(), (toilet) => {
    // The pivot is 50 mm in from the side of the tank, and the lever 75 mm long.
    toilet.stands("flushGrip", [-0.1425, 0.734, 0.263], [0, 1, 0]);
    toilet.shifts("flushGrip", { flush: 25 }, [
      0.0375 * (Math.cos(25 * RADIAN) - 1),
      -0.0375 * Math.sin(25 * RADIAN),
      0,
    ]);
    toilet.refuses({ flush: 25.1 }, { flush: -0.1 });
  }));

test("keeps the seat of a toilet within the range of the standard", (): void => {
  for (const seat of [0.43, 0.485])
    readPart(AutoMovieArchetypeToilet.part({ seat }), (toilet) => toilet.stands("seat", [0, seat, 0.756]));
});

test("refuses a toilet whose opening goes behind its ring", (): void =>
  refusePart(AutoMovieArchetypeToilet.part({ openingDepth: 0.35 }), /positive/));

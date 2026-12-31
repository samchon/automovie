import assert from "node:assert/strict";
import { test } from "vitest";

import { readPart } from "../../internal/test/archetypes/readPart";
import { refusePart } from "../../internal/test/archetypes/refusePart";
import { AutoMovieArchetypeToilet } from "./AutoMovieArchetypeToilet";

const RADIAN = Math.PI / 180;

test("raises the ring of a toilet no further than its lid", (): void =>
  readPart(AutoMovieArchetypeToilet.part(), (toilet) => {
    assert.ok(Math.abs(toilet.weigh().mass - 38) <= 1e-9);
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

test("tracks floorWidth/floorDepth/footDepth and enforces specimen mode and bowl constraints", (): void => {
  const specimen = AutoMovieArchetypeToilet.part({
    source: "specimen",
    length: 0.68,
    seat: 0.4,
    seatDepth: 0.4,
    tankDepth: 0.17,
    tankTop: 0.78,
    tankWidth: 0.38,
    wallGap: 0.01,
    floorWidth: 0.1,
    floorDepth: 0.13,
    footDepth: 0.3,
  });
  assert.equal(specimen.draw?.choices?.source.value, "specimen");
  assert.equal(specimen.draw?.fixed?.floorDepth, 0.13);
  assert.equal(specimen.draw?.fixed?.footDepth, 0.3);
  refusePart(AutoMovieArchetypeToilet.part({ floorDepth: 0.6 }), /hollow lies inside its wall/);
  refusePart(AutoMovieArchetypeToilet.part({ wellDepth: 0.47 }), /floor lies above the room/);
});

import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { readPart } from "../../../internal/test/archetypes/readPart";
import { refusePart } from "../../../internal/test/archetypes/refusePart";
import { AutoMovieArchetypeShower as Shower } from "./AutoMovieArchetypeShower";

test("puts the valve and the head of a shower across from its seat", (): void =>
  readPart(Shower.part(), (shower) => {
    shower.spans([-0.5075, 0, 0], [0.5075, 2, 0.965]);
    assert.ok(Math.abs(shower.weigh().mass - 85) <= 1e-9);
    shower.stands("top", [0, 0.013, 0.5075], [0, 1, 0]);
    shower.stands("threshold", [0, 0.013, 0.965], [0, 1, 0]);
    shower.stands("entry", [0, 0.013, 0.965], [0, 1, 0]);
    // The seat runs 840 mm from the back wall, and its middle is 470 mm from the back.
    shower.stands("seat", [0.065, 0.4705, 0.47], [0, 1, 0]);
    shower.stands("controlFace", [-0.4175, 1.1055, 0.47], [1, 0, 0]);
    shower.stands("spray", [-0.3075, 1.913, 0.47], [0, -1, 0]);
    assertTriple(
      shower.port("controlFace", { control: 150 }).along,
      [0, -0.5, -Math.sqrt(0.75)],
      "valve at 150 degrees",
    );
    shower.shifts("controlFace", { control: 150 }, [0, 0, 0]);
    shower.refuses({ control: 150.1 }, { control: -0.1 });
    shower.omits("pouring");
  }));

test("keeps the seat and the valve of a shower within the ranges of the standard", (): void => {
  for (const [seat, seatDepth, control] of [
    [0.43, 0.38, 0.965],
    [0.485, 0.405, 1.22],
  ] as const)
    readPart(Shower.part({ seat, seatDepth, control }), (shower) => {
      shower.stands("seat", [0.4575 - seatDepth, 0.013 + seat, 0.47]);
      shower.stands("controlFace", [-0.4175, 0.013 + control, 0.47]);
    });
});

test("lets water run from every hole of a shower head where a stream is stated", (): void =>
  readPart(
    Shower.part({ stream: { flow: 1.5e-4, speed: 3, falls: 1.9 }, build: { threads: 5 } }),
    (shower) => shower.shifts("spray", { pouring: 1 }, [0, 0, 0]),
  ));

test("refuses a shower with no room left for its seat", (): void =>
  refusePart(Shower.part({ seatGap: 1 }), /positive/));

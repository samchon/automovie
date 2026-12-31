import assert from "node:assert/strict";
import { test } from "vitest";

import { readPart } from "../../../internal/test/archetypes/readPart";
import { refusePart } from "../../../internal/test/archetypes/refusePart";
import { AutoMovieArchetypeKayak } from "./AutoMovieArchetypeKayak";

const TILT: number = (70 * Math.PI) / 180;

test("floats a kayak at its published size with its seat over the bottom", (): void =>
  readPart(AutoMovieArchetypeKayak.part(), (kayak) => {
    assert.deepEqual(kayak.sites(), ["leftFoot", "rightFoot", "seat"]);
    // The coaming of 24 mm lies half over the deck.
    kayak.spans([-0.37, -0.14, -1.83], [0.37, 0.202, 1.83]);
    kayak.stands("seat", [0, -0.046, -0.13], [0, 1, 0]);
    assert.ok(Math.abs(kayak.weigh().mass - 22) <= 1e-6);
  }));

test("slides each footbrace of a kayak along its rail by itself", (): void =>
  readPart(AutoMovieArchetypeKayak.part(), (kayak) => {
    // The sole meets the face of a plate 24 mm thick that leans 70 degrees back from the feet.
    const at = [-0.015 + 0.012 * Math.cos(TILT), 0.53 - 0.012 * Math.sin(TILT)] as const;
    const out = [0, Math.cos(TILT), -Math.sin(TILT)] as const;
    kayak.stands("leftFoot", [0.12025, ...at], out);
    kayak.stands("rightFoot", [-0.12025, ...at], out);
    for (const travel of [-0.2, 0.13, 0.2]) {
      kayak.shifts("leftFoot", { leftFootSlide: travel }, [0, 0, travel]);
      kayak.shifts("rightFoot", { rightFootSlide: travel }, [0, 0, travel]);
      kayak.shifts("rightFoot", { leftFootSlide: travel }, [0, 0, 0]);
    }
    kayak.refuses({ leftFootSlide: 0.21 }, { rightFootSlide: -0.21 });
  }));

test("spreads the feet of a kayak with its beam", (): void =>
  readPart(AutoMovieArchetypeKayak.part({ beam: 0.8 }), (kayak) => {
    const [x] = kayak.port("leftFoot").at;
    assert.ok(Math.abs(x - 0.13) <= 1e-9, `${x}`);
  }));

test("refuses a kayak whose footplates have no width", (): void =>
  refusePart(AutoMovieArchetypeKayak.part({ plateWidth: 0 }), /positive/));

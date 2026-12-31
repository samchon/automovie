import assert from "node:assert/strict";
import { test } from "vitest";

import { readPart } from "../../internal/test/archetypes/readPart";
import { AutoMovieArchetypeServiceJack } from "./AutoMovieArchetypeServiceJack";

test("service jack lifts its mount with the crank and refuses travel beyond its range", () => {
  readPart(AutoMovieArchetypeServiceJack.part(), (jack) => {
    assert.deepEqual(jack.sites(), ["grip", "mount"]);
    assert.ok(Math.abs(jack.weigh().mass - 3) <= 1e-6);
    jack.stands("mount", [0, 0.22, 0], [0, 1, 0]);
    assert.ok(Math.abs(jack.follows("lift", "turn", 360) - 0.08) <= 1e-9);
    jack.shifts("mount", { turn: 360 }, [0, 0.08, 0]);
    jack.refuses({ turn: 361 });
  });
});

test("service jack uses its authored rise per turn", () => {
  readPart(AutoMovieArchetypeServiceJack.part({ jackRise: 0.04 }), (jack) => {
    jack.shifts("mount", { turn: 720 }, [0, 0.08, 0]);
    jack.refuses({ turn: 721 });
  });
});

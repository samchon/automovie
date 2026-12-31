import assert from "node:assert/strict";
import { test } from "vitest";

import { readPart } from "../../internal/test/archetypes/readPart";
import { AutoMovieArchetypeWheelFastener } from "./AutoMovieArchetypeWheelFastener";

test("wheel fastener turns its head and carried drive about its stem", () => {
  readPart(AutoMovieArchetypeWheelFastener.part(), (fastener) => {
    assert.deepEqual(fastener.sites(), ["drive", "mount"]);
    fastener.stands("mount", [0, 0, 0], [1, 0, 0]);
    fastener.stands("drive", [0.034, 0, 0], [1, 0, 0]);
    fastener.shifts("drive", { turn: 725 }, [0, 0, 0]);
    assert.ok(Math.abs(fastener.weigh().mass - 0.25) <= 1e-6);
  });
});

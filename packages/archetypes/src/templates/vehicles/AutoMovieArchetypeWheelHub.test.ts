import assert from "node:assert/strict";
import { test } from "vitest";

import { readPart } from "../../internal/test/archetypes/readPart";
import { AutoMovieArchetypeWheelHub } from "./AutoMovieArchetypeWheelHub";

test("wheel hub spins its pilot while its carrier stands still", () => {
  readPart(AutoMovieArchetypeWheelHub.part(), (hub) => {
    assert.deepEqual(hub.sites(), ["fastenerMount", "liftMount", "mount"]);
    hub.stands("mount", [0, 0.32, 0], [1, 0, 0]);
    hub.stands("liftMount", [-0.1275, 0.22, 0], [0, -1, 0]);
    hub.shifts("liftMount", { spin: 137 }, [0, 0, 0]);
    hub.shifts("mount", { spin: 137 }, [0, 0, 0]);
    assert.ok(Math.abs(hub.weigh().mass - 12) <= 1e-6);
  });
});

import assert from "node:assert/strict";
import { test } from "vitest";

import { readPart } from "../../internal/test/archetypes/readPart";
import { AutoMovieArchetypeQuadrupedEquipment } from "./AutoMovieArchetypeQuadrupedEquipment";

test("carries a yoke hitch and the loads on a connected pack frame", () => {
  const yoke = { width: 0.7, radius: 0.04, hookOpening: 0.06, massKg: 4 };
  const pack = { length: 0.55, width: 0.3, thickness: 0.04, halfSpan: 0.28, massKg: 6 };
  readPart(AutoMovieArchetypeQuadrupedEquipment.part({ yoke }), (frame) =>
    frame.stands("hitch", [0, 0.01, 0.09], [0, 1, 0]),
  );
  readPart(AutoMovieArchetypeQuadrupedEquipment.part({ yoke, pack }), (frame) => {
    frame.stands("hitch", [0, 0.01, 0.405], [0, 1, 0]);
    frame.stands("leftLoad", [0.32, 0, 0], [1, 0, 0]);
    frame.stands("rightLoad", [-0.32, 0, 0], [-1, 0, 0]);
    assert.ok(Math.abs(frame.weigh().mass - 10) < 1e-9);
  });
});

test("QuadrupedEquipment.attach builds a clearance-settled Part.attach mount on the wearer saddle site", () => {
  const use = AutoMovieArchetypeQuadrupedEquipment.attach({ type: "reference", target: "part-model", id: "ox" });
  assert.ok(use.attach !== undefined);
  assert.equal(use.attach.wearer.id, "ox");
  assert.equal(use.attach.target, "site");
  assert.equal(use.attach.id, "saddle");
  assert.deepEqual(use.attach.clear, { parts: ["trunk"], toward: [0, 1, 0], gap: 0.002 });
});

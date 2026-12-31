import assert from "node:assert/strict";
import { test } from "vitest";

import { readPart } from "../../internal/test/archetypes/readPart";
import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { AutoMovieArchetypeQuadrupedLead } from "./AutoMovieArchetypeQuadrupedLead";

test("holds either lead along the rope as the swivel turns", () => {
  for (const [side, sign] of [["left", 1], ["right", -1]] as const)
    readPart(AutoMovieArchetypeQuadrupedLead.part({ side, leadLength: 2 }), (lead) => {
      lead.stands("leadRing", [sign * 0.085, 0, 0]);
      lead.stands("leadEnd", [sign * 2.085, 0, 0]);
      for (const leadSwivel of [0, 90, 180]) {
        const grip = lead.port("lead", { leadSwivel });
        assertTriple(grip.along, [sign, 0, 0], side);
        assertTriple(grip.at, [sign * 1.685, 0, 0], side);
      }
      assert.ok(Math.abs(lead.weigh().mass - 0.25) < 1e-9);
    });
});

test("QuadrupedLead.attach builds a clearance-settled Part.attach mount on the wearer poll site", () => {
  const use = AutoMovieArchetypeQuadrupedLead.attach({ type: "reference", target: "part-model", id: "ox" });
  assert.ok(use.attach !== undefined);
  assert.equal(use.attach.wearer.id, "ox");
  assert.equal(use.attach.target, "site");
  assert.equal(use.attach.id, "poll");
  assert.deepEqual(use.attach.clear, { parts: ["neck"], toward: [0, 0, -1], gap: 0.002 });
});

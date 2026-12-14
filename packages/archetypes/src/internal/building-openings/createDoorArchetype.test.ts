import assert from "node:assert/strict";
import { test } from "vitest";
import { createDoorArchetype } from "./createDoorArchetype";
import { requireArchetypeFixture } from "../seeded-parameters/requireArchetypeFixture";

const INCH: number = 0.0254;

test("gives a hinged leaf's clear opening as its width less its thickness, off-centre by half of it", (): void => {
  // A 3 ft 0 in by 6 ft 8 in leaf, 1-3/4 in thick: opened square, the leaf
  // stands in the opening on its hinge side, leaving 34-1/4 in clear from the floor.
  for (const [hinge, sign] of [
    ["right", -1],
    ["left", 1],
  ] satisfies ["left" | "right", number][]) {
    const aperture = requireArchetypeFixture(createDoorArchetype({
      kind: "hinged",
      hinge,
      nominalWidth: "3ft0in",
      nominalHeight: "6ft8in",
      nominalThickness: "1-3/4in",
    })).affordance("aperture");
    assert.equal(aperture.kind, "aperture");
    assert.ok(Math.abs((aperture.width ?? NaN) - (36 - 1.75) * INCH) <= 1e-12, hinge);
    assert.ok(Math.abs((aperture.height ?? NaN) - 80 * INCH) <= 1e-12, hinge);
    assert.ok(Math.abs(aperture.frame.translation.x - (sign * 1.75 * INCH) / 2) <= 1e-12, hinge);
    assert.equal(aperture.frame.translation.y, 0);
    assert.equal(aperture.frame.translation.z, 0);
  }
});

test("moves a sliding leaf on a slider and a hinged leaf on a hinge", (): void => {
  const sliding = requireArchetypeFixture(createDoorArchetype({ kind: "sliding", latchBackset: "2-3/4in" }, 31));
  assert.equal(sliding.affordance("slide").kind, "slider");
  const hinged = requireArchetypeFixture(createDoorArchetype({ kind: "hinged", hardware: "knob" }, 31));
  assert.equal(hinged.affordance("hinge").kind, "hinge");
  assert.ok((hinged.affordance("hinge").travel ?? 0) > 0);
});

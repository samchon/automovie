import assert from "node:assert/strict";
import { test } from "vitest";

import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { assertArchetypeSurface } from "../../../internal/test/archetypes/assertArchetypeSurface";
import { AutoMovieArchetypeScenicStandard } from "./AutoMovieArchetypeScenicStandard";

/** The stage's positioned-contact tolerance, metres. */
const MILLIMETRE: number = 0.001;

function close(actual: number, expected: number, label: string): void {
  assert.ok(
    Math.abs(actual - expected) <= MILLIMETRE,
    `${label}: ${actual} is not ${expected}`,
  );
}

test("lays every kind's upright face on the head's outer face", (): void => {
  for (const kind of AutoMovieArchetypeScenicStandard.KINDS)
    for (const seed of [1, 2, 3])
      assertArchetypeSurface(
        requireArchetypeFixture(AutoMovieArchetypeScenicStandard.create({ kind }, seed)),
        "face",
        "upright",
      );
});

test("grounds the shaft, mounts a square or round head on its front and grips its clear length below the head", (): void => {
  for (const kind of AutoMovieArchetypeScenicStandard.KINDS) {
    const model = requireArchetypeFixture(
      AutoMovieArchetypeScenicStandard.create({
        kind,
        length: 1.7,
        shaftDiameter: 0.036,
        headSpan: 0.53,
        faceDepth: 0.016,
      }),
    );
    const shaft = archetypeExtent(model, "y", ["shaft"]);
    const panel = archetypeExtent(model, "y", ["panel"]);
    const shaftX = archetypeExtent(model, "x", ["shaft"]);
    const panelZ = archetypeExtent(model, "z", ["panel"]);
    close(panel.size, 0.53, `${kind} head height`);
    close(archetypeExtent(model, "x", ["panel"]).size, 0.53, `${kind} head width`);
    close(panelZ.size, 0.016, `${kind} face depth`);
    close(panelZ.low, archetypeExtent(model, "z", ["shaft"]).high, `${kind} head on the shaft's front`);
    close(shaft.low, 0, `${kind} grounded`);
    close(shaft.high, 1.7, `${kind} length`);
    close(shaftX.size, 0.036, `${kind} shaft`);
    const grip = model.affordance("grip");
    assert.equal(grip.kind, "handle");
    close(grip.aperture!, shaftX.size, `${kind} grip aperture`);
    close(grip.frame.translation.y - grip.length! / 2, shaft.low, `${kind} grip low end`);
    close(grip.frame.translation.y + grip.length! / 2, panel.low, `${kind} grip high end`);
  }
});

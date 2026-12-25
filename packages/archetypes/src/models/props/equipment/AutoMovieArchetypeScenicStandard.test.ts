import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { TEXTILE_INPUTS } from "../../../executable/cases/internal/TEXTILE_INPUTS";
import assert from "node:assert/strict";
import { test } from "vitest";

import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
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
        AutoMovieArchetypeScenicStandard.create({ kind, ...TEXTILE_INPUTS.standard, length: 1.3 + seed * 0.2 }, seed),
        "face",
        "upright",
      );
});

test("grounds the shaft, mounts a square or round head on its front and grips its clear length below the head", (): void => {
  for (const kind of AutoMovieArchetypeScenicStandard.KINDS) {
    const publication = requireArchetypeFixture(compiler.model.compile(
    AutoMovieArchetypeScenicStandard.create({ kind, ...TEXTILE_INPUTS.standard }),
  ));
  const reader = requireArchetypeFixture(compiler.model.prepare(publication, {
    tables: ["extent"], sites: [],
  }));
    const shaft = archetypeExtent(reader, "y", ["shaft"]);
    const panel = archetypeExtent(reader, "y", ["panel"]);
    const shaftX = archetypeExtent(reader, "x", ["shaft"]);
    const panelZ = archetypeExtent(reader, "z", ["panel"]);
    close(panel.size, TEXTILE_INPUTS.standard.headSpan, `${kind} head height`);
    close(archetypeExtent(reader, "x", ["panel"]).size, TEXTILE_INPUTS.standard.headSpan, `${kind} head width`);
    close(panelZ.size, TEXTILE_INPUTS.standard.faceDepth, `${kind} face depth`);
    close(panelZ.low, archetypeExtent(reader, "z", ["shaft"]).high, `${kind} head on the shaft's front`);
    close(shaft.low, 0, `${kind} grounded`);
    close(shaft.high, TEXTILE_INPUTS.standard.length, `${kind} length`);
    close(shaftX.size, TEXTILE_INPUTS.standard.shaftDiameter, `${kind} shaft`);
    const grip = publication.model.affordances.find(({ id }) => id === "grip");
    assert.ok(grip);
    close(grip.aperture!, shaftX.size, `${kind} grip aperture`);
    close(grip.frame.translation.y - grip.length! / 2, shaft.low, `${kind} grip low end`);
    close(grip.frame.translation.y + grip.length! / 2, panel.low, `${kind} grip high end`);
  }
});

test("sets a banner's crossbarDiameter from the stated value and defaults to shaftDiameter", (): void => {
  const stock = requireArchetypeFixture(
    compiler.model.compile(
      AutoMovieArchetypeScenicStandard.create({
        kind: "banner",
        ...TEXTILE_INPUTS.standard,
      }),
    ),
  ).model;
  const slim = requireArchetypeFixture(
    compiler.model.compile(
      AutoMovieArchetypeScenicStandard.create({
        kind: "banner",
        ...TEXTILE_INPUTS.standard,
        crossbarDiameter: 0.024,
      }),
    ),
  ).model;
  assert.equal(stock.dimensions.crossbarDiameter, TEXTILE_INPUTS.standard.shaftDiameter);
  assert.equal(slim.dimensions.crossbarDiameter, 0.024);
});

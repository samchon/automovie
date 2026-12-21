import { FISHING_INPUTS } from "../../../executable/cases/internal/FISHING_INPUTS";
import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import { AutoMovieArchetypeSpinningRod } from "./AutoMovieArchetypeSpinningRod";

describe("AutoMovieArchetypeSpinningRod", (): void => {
  test("runs the blank up the given length at the given weight, gripped over its butt, refusing a length past the installation limit", (): void => {
    const publication = requireArchetypeFixture(compiler.model.compile(AutoMovieArchetypeSpinningRod.create(FISHING_INPUTS.rod)));
    const rod = publication.model;
    const reader = requireArchetypeFixture(compiler.model.prepare(publication, { tables: ["extent"], sites: [] }));
    assert.ok(Math.abs(archetypeExtent(reader, "y", ["rod"]).high - 2.1) <= 1e-12, "the blank's length");
    assert.ok(Math.abs(rod.affordances.find(({ id }) => id === "tip")!.frame.translation.y - 2.1) <= 1e-12, "the tip at its end");
    const grip = rod.affordances.find(({ id }) => id === "grip")!;
    assert.ok(grip.length !== undefined && grip.length > 0 && grip.length < 2.1, "a butt grip shorter than the blank");
    assert.ok(Math.abs(grip.frame.translation.y - grip.length / 2) <= 1e-12, "at the middle of the run up from the butt");
    assert.ok(Math.abs((rod.properties?.mass ?? 0) - 0.4) <= 1e-12);
    const refused = compiler.model.compile(AutoMovieArchetypeSpinningRod.create({
      ...FISHING_INPUTS.rod, length: FISHING_INPUTS.rod.maximumLength + 0.5,
    }));
    assert.ok(!refused.success);
    assert.ok(refused.errors.some(({ segments }) => segments.includes("length")));
  });

  test("hangs the reel just above the grip and swings the knob the given crank radius from the hub", (): void => {
    for (const crank of [0.045, 0.055]) {
      const publication = requireArchetypeFixture(compiler.model.compile(AutoMovieArchetypeSpinningRod.create({ ...FISHING_INPUTS.rod, crank }, 4)));
      const rod = publication.model;
      const reader = requireArchetypeFixture(compiler.model.prepare(publication, { tables: ["extent", "site"], sites: ["handle"] }));
      const hub = rod.affordances.find(({ id }) => id === "crank")!;
      const handle = rod.affordances.find(({ id }) => id === "handle")!;
      assert.equal(handle.rides, "crank");
      assert.deepEqual(hub.parts, ["arm", "knob"]);
      assert.ok(Math.abs(hub.frame.translation.y - handle.frame.translation.y - crank) <= 1e-12, `${crank} below the hub`);
      assert.ok(Math.abs(hub.frame.translation.z - handle.frame.translation.z) <= 1e-12, `${crank} level with the hub`);
      const reel = archetypeExtent(reader, "y", ["reel"]);
      assert.ok(reel.low >= rod.affordances.find(({ id }) => id === "grip")!.length! - 1e-12, `${crank} clear of the grip`);
      const turned = requireArchetypeFixture(reader.read({
        type: "site", state: { crank: [90] }, id: "handle",
        placement: {
          translation: { x: 0, y: 0, z: 0 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
          scale: { x: 1, y: 1, z: 1 },
        },
      })).frame.translation;
      assert.ok(Math.abs(turned.x - handle.frame.translation.x) <= 1e-12);
      assert.ok(Math.abs(turned.y - hub.frame.translation.y) <= 1e-12);
      assert.ok(Math.abs(turned.z - hub.frame.translation.z - crank) <= 1e-12);
      const knob = archetypeExtent(reader, "x", ["knob"]);
      assert.ok(handle.frame.translation.x >= knob.low && handle.frame.translation.x <= knob.high, `${crank} held on the knob`);
    }
  });
});

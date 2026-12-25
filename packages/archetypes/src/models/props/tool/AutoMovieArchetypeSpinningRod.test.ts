import { FISHING_INPUTS } from "../../../executable/cases/internal/FISHING_INPUTS";
import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeSpinningRod } from "./AutoMovieArchetypeSpinningRod";
import { requireDrawnFaults } from "../../../executable/cases/internal/requireDrawnFaults";

describe("AutoMovieArchetypeSpinningRod", (): void => {
  test("runs the blank up the given length at the given weight, gripped over its butt, reporting a length past the installation limit", (): void => {
    const publication = requireArchetypeFixture(compiler.model.compile(AutoMovieArchetypeSpinningRod.create(FISHING_INPUTS.rod)));
    const rod = publication.model;
    const reader = requireArchetypeFixture(compiler.model.prepare(publication, { tables: ["extent"], sites: [] }));
    assert.ok(Math.abs(archetypeExtent(reader, "y", ["rod"]).high - FISHING_INPUTS.rod.length) <= 1e-12, "the blank's length");
    assert.ok(Math.abs(rod.affordances.find(({ id }) => id === "tip")!.frame.translation.y - FISHING_INPUTS.rod.length) <= 1e-12, "the tip at its end");
    const grip = rod.affordances.find(({ id }) => id === "grip")!;
    assert.ok(grip.length !== undefined && grip.length > 0 && grip.length < FISHING_INPUTS.rod.length, "a butt grip shorter than the blank");
    assert.ok(Math.abs(grip.frame.translation.y - grip.length / 2) <= 1e-12, "at the middle of the run up from the butt");
    assert.ok(Math.abs((rod.properties?.mass ?? 0) - FISHING_INPUTS.rod.mass) <= 1e-12);
    const faulty = compiler.model.compile(AutoMovieArchetypeSpinningRod.create({
      ...FISHING_INPUTS.rod, length: FISHING_INPUTS.rod.maximumLength + 0.5,
    }));
    const faults = requireDrawnFaults(faulty);
    assert.ok(faults.some(({ segments }) => segments.includes("length")));
  });

  test("narrows the blank to its tip and runs the line through a guide at the tip", (): void => {
    const publication = requireArchetypeFixture(compiler.model.compile(
      AutoMovieArchetypeSpinningRod.create({ ...FISHING_INPUTS.rod, tipDiameter: 0.003, guide: 0.012 }),
    ));
    const reader = requireArchetypeFixture(compiler.model.prepare(publication, { tables: ["extent"], sites: [] }));
    const line = archetypeExtent(reader, "y", ["line-rod"]);
    const last = archetypeExtent(reader, "y", ["guide-5"]);
    const first = archetypeExtent(reader, "y", ["guide-0"]);
    assert.ok(Math.abs(last.high - FISHING_INPUTS.rod.length) <= 1e-12, "the last guide at the tip");
    assert.ok(Math.abs(line.high - (last.low + last.high) / 2) <= 1e-9, "the line ends in it");
    assert.ok(Math.abs(line.low - (first.low + first.high) / 2) <= 1e-9, "and starts in the first");
    assert.ok(first.low > archetypeExtent(reader, "y", ["spool"]).high, "beyond the spool");
    // The guides stand under the rod: the line passes the blank without touching it.
    assert.ok(archetypeExtent(reader, "z", ["line-rod"]).high < archetypeExtent(reader, "z", ["rod"]).low);
  });

  test("turns the rotor round the spool as often as the line of one crank turn wraps it", (): void => {
    for (const [spool, retrieve] of [[0.04, 0.75], [0.05, 0.6]] as const) {
      const publication = requireArchetypeFixture(compiler.model.compile(
        AutoMovieArchetypeSpinningRod.create({ ...FISHING_INPUTS.rod, spool, retrieve }),
      ));
      const reader = requireArchetypeFixture(compiler.model.prepare(publication, { tables: ["extent"], sites: [] }));
      const turns: number = retrieve / (Math.PI * spool);
      const axis = archetypeExtent(reader, "z", ["spool"]);
      const middle: number = (axis.low + axis.high) / 2;
      const rest = archetypeExtent(reader, "x", ["rotor"]);
      const turned = archetypeExtent(reader, "z", ["rotor"], { crank: [90 / turns] });
      assert.ok(Math.abs((rest.low + rest.high) / 2 - (middle - (turned.low + turned.high) / 2)) <= 1e-9, `${spool} a quarter turn`);
    }
  });

  test("hangs the reel just above the grip and swings the knob the given crank radius from the hub", (): void => {
    for (const crank of [0.045, 0.055]) {
      const publication = requireArchetypeFixture(compiler.model.compile(AutoMovieArchetypeSpinningRod.create({ ...FISHING_INPUTS.rod, crank }, 4)));
      const rod = publication.model;
      const reader = requireArchetypeFixture(compiler.model.prepare(publication, { tables: ["extent", "site"], sites: ["crankGrip"] }));
      const hub = rod.affordances.find(({ id }) => id === "crank")!;
      const handle = rod.affordances.find(({ id }) => id === "crankGrip")!;
      assert.equal(handle.rides, "crank");
      assert.deepEqual(hub.parts, ["arm", "knob"]);
      assert.ok(Math.abs(hub.frame.translation.y - handle.frame.translation.y - crank) <= 1e-12, `${crank} below the hub`);
      assert.ok(Math.abs(hub.frame.translation.z - handle.frame.translation.z) <= 1e-12, `${crank} level with the hub`);
      const reel = archetypeExtent(reader, "y", ["reel"]);
      assert.ok(reel.low >= rod.affordances.find(({ id }) => id === "grip")!.length! - 1e-12, `${crank} clear of the grip`);
      const turned = requireArchetypeFixture(reader.read({
        type: "site", state: { crank: [90] }, id: "crankGrip",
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

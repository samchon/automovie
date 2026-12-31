import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { FISHING_INPUTS } from "../../../executable/cases/internal/FISHING_INPUTS";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { prepareArchetype } from "../../../internal/test/archetypes/prepareArchetype";
import { prepareStationery } from "../../../internal/test/archetypes/prepareStationery";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { stationerySite } from "../../../internal/test/archetypes/stationerySite";
import { AutoMovieArchetypeSpinningRod } from "./AutoMovieArchetypeSpinningRod";

describe("AutoMovieArchetypeSpinningRod", (): void => {
  test("runs the line under the blank to the tip guide and winds it by the turns one crank turn needs", (): void => {
    const own = { ...FISHING_INPUTS.rod, tipDiameter: 0.003, guide: 0.012, spool: 0.05, retrieve: 0.6, crank: 0.055 };
    const { model, reader } = prepareStationery(AutoMovieArchetypeSpinningRod.create(own), true);
    const same = (actual: number, expected: number, label: string): void =>
      assert.ok(Math.abs(actual - expected) <= 1e-9, `${label}: ${actual}, not ${expected}`);
    const middle = ({ low, high }: { low: number; high: number }): number => (low + high) / 2;
    same(model.properties!.mass, own.mass, "mass");
    const line = archetypeExtent(reader, "y", ["line-rod"]);
    const first = archetypeExtent(reader, "y", ["guide-0"]);
    const last = archetypeExtent(reader, "y", ["guide-5"]);
    same(last.high, own.length, "the last guide at the tip");
    same(line.high, middle(last), "the line ends in it");
    same(line.low, middle(first), "and starts in the first");
    assert.ok(first.low > archetypeExtent(reader, "y", ["spool"]).high, "beyond the spool");
    // The guides stand under the rod: the line passes the blank without touching it.
    assert.ok(archetypeExtent(reader, "z", ["line-rod"]).high < archetypeExtent(reader, "z", ["rod"]).low);

    const turns: number = own.retrieve / (Math.PI * own.spool);
    same(
      middle(archetypeExtent(reader, "z", ["spool"])) -
        middle(archetypeExtent(reader, "z", ["rotor"], { crank: [90 / turns] })),
      middle(archetypeExtent(reader, "x", ["rotor"])),
      "the rotor a quarter turn on",
    );

    const hub = stationerySite(model, "crank");
    const handle = stationerySite(model, "crankGrip");
    assert.equal(handle.rides, "crank");
    assert.deepEqual(hub.parts, ["arm", "knob"]);
    same(hub.frame.translation.y - handle.frame.translation.y, own.crank, "the knob below its hub");
    same(handle.frame.translation.z, hub.frame.translation.z, "level with it");
    assert.ok(
      archetypeExtent(reader, "y", ["reel"]).low >= stationerySite(model, "grip").length! - 1e-12,
      "the reel clear of the grip",
    );
    const knob = archetypeExtent(reader, "x", ["knob"]);
    assert.ok(handle.frame.translation.x >= knob.low && handle.frame.translation.x <= knob.high, "held on the knob");
    const turned = stationerySite(
      requireArchetypeFixture(reader.read({ type: "pose", state: { crank: [90] } })),
      "crankGrip",
    ).frame.translation;
    same(turned.x, handle.frame.translation.x, "turned beside the reel");
    same(turned.y, hub.frame.translation.y, "turned level");
    same(turned.z, hub.frame.translation.z + own.crank, "turned ahead");
  });
});

test("the fishing line passes through the carried guides as the blank bends", () => {
  const bow = 0.12;
  const rod = prepareArchetype(AutoMovieArchetypeSpinningRod.create({
    ...FISHING_INPUTS.rod, guides: 4, bow,
  }));
  const lines = ["line-spool", "line-rod-1", "line-rod-2", "line-rod-3"];
  assert.deepEqual(rod.model.spans.map(({ id }) => id).sort(), [...lines].sort());
  for (const amount of [0, bow, 0]) {
    const state = { bow: [amount] };
    const spans = lines.map((id) => rod.line(id, state));
    for (const [i, span] of spans.entries()) {
      if (i > 0) assert.deepEqual(span.from, spans[i - 1]!.to);
      for (const axis of ["y", "z"] as const) {
        const ring = archetypeExtent(rod.reader, axis, [`guide-${i}`], state);
        assert.ok(span.to[axis] >= ring.low && span.to[axis] <= ring.high, `guide ${i} on ${axis}`);
      }
    }
    if (amount === 0) assert.ok(Math.abs(rod.site("tip", state).z) < 1e-9);
    else assert.ok(rod.site("tip", state).z < 0);
  }
});

test("SpinningRod reports the original guides count before expanding its members", () => {
  for (const guides of [0, 2.5, 0x1_0000_0000]) {
    const result = archetypeFamilyCompiler.model.compile(
      AutoMovieArchetypeSpinningRod.create({ ...FISHING_INPUTS.rod, guides, bow: 0.12 }),
    );
    assert.ok(!result.success);
    assert.ok(result.errors.some(({ kind, segments, value }) =>
      kind === "range" && segments.at(-1) === "guides" && value === guides), JSON.stringify(result.errors));
  }
});

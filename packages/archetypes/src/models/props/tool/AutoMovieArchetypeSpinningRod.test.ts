import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { FISHING_INPUTS } from "../../../executable/cases/internal/FISHING_INPUTS";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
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

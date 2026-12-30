import { AutoMovieGeometryModel } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { ACCESSORY_INPUTS } from "../../../executable/cases/internal/ACCESSORY_INPUTS";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { prepareStationery } from "../../../internal/test/archetypes/prepareStationery";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { stationerySite } from "../../../internal/test/archetypes/stationerySite";
import { AutoMovieArchetypeUmbrella } from "./AutoMovieArchetypeUmbrella";

describe("AutoMovieArchetypeUmbrella", (): void => {
  test("a furled umbrella takes its author's sizes, ribs and handle", (): void => {
    const umbrella = AutoMovieArchetypeUmbrella.create({
      model: "specimen", open: false, length: 0.6, canopy: 0.7, mass: 0.25,
      gripDiameter: 0.025, build: { ribs: 6, handle: 0.09 },
    });
    const { reader, model } = prepareStationery(umbrella);
    const panels: unknown[] = [];
    const stretchers: string[] = [];
    const lugs: string[] = [];
    AutoMovieGeometryModel.visitModelGroups(
      umbrella.groups!, model.provenance.models, (e) => assert.fail(e.reason),
      ({ skinTubes, lines, carries }) => {
        panels.push(...(skinTubes?.canopy ?? []));
        stretchers.push(...(lines ?? []).map(({ id }) => id));
        lugs.push(...(carries?.runner ?? []));
      },
    );
    assert.deepEqual(stretchers, [
      "stretcher-0", "stretcher-1", "stretcher-2", "stretcher-3", "stretcher-4", "stretcher-5",
    ]);
    assert.deepEqual(lugs, ["lug-0", "lug-1", "lug-2", "lug-3", "lug-4", "lug-5"]);
    assert.deepEqual(panels, [
      ["rib-0", "rib-1"], ["rib-1", "rib-2"], ["rib-2", "rib-3"],
      ["rib-3", "rib-4"], ["rib-4", "rib-5"], ["rib-5", "rib-0"],
    ].map((pair) => ({ type: "cover", parts: pair, bones: pair })));
    const y = archetypeExtent(reader, "y");
    assert.ok(Math.abs(y.low) <= 1e-12 && Math.abs(y.high - 0.6) <= 1e-12);
    assert.ok(Math.abs(archetypeExtent(reader, "x", ["handle"]).size - 0.025) <= 1e-12);
    assert.ok(Math.abs(model.properties!.mass - 0.25) <= 1e-12);
    assert.equal(model.affordances.filter(({ id }) => /^rib\d+$/.test(id)).length, 6);
    const grip = stationerySite(model, "grip");
    assert.deepEqual([grip.aperture, grip.length], [0.025, 0.09]);
    assert.ok(Math.abs(grip.frame.translation.y - 0.045) <= 1e-12);
    assert.ok(!model.affordances.some(({ id }) => id === "canopy"), "a furled umbrella covers nothing");
  });

  test("an umbrella rests open or furled as one mechanism, whose runner goes the same way between the two", (): void => {
    const resting = (open: boolean) => {
      const { reader, model } = prepareStationery(AutoMovieArchetypeUmbrella.create({
        model: "classic", open, build: { ferrule: 0.05 }, ...ACCESSORY_INPUTS.umbrella,
      }));
      const runner = stationerySite(model, "runner");
      assert.equal(runner.kind, "slider");
      const width = (slid: number): number => {
        const { min, max } = requireArchetypeFixture(reader.read({
          type: "extent", state: { runner: [slid] }, parts: ["rib-2", "rib-6"], along: { x: 1, y: 0, z: 0 },
        }));
        return max - min;
      };
      return { model, parts: model.parts.map(({ id }) => id), travel: runner.travel!, width };
    };
    const furled = resting(false);
    const open = resting(true);
    assert.deepEqual(open.parts, furled.parts);
    // A closing runner stops 10 micrometres before rib and stretcher line up.
    assert.ok(Math.abs(open.travel - furled.travel) <= 1.1e-5);
    assert.ok(Math.abs(open.width(0) - furled.width(furled.travel)) <= 1e-6);
    assert.ok(open.width(open.travel) < 0.05, `${open.width(open.travel)}`);
    // The axes of two opposite ribs end at the rim of the 1.2 m canopy, and a corner leans beyond.
    const span = open.width(0);
    assert.ok(span >= 1.2 && span <= 1.204, `${span}`);
    const canopy = stationerySite(open.model, "canopy");
    assert.equal(canopy.width, 1.2);
    assert.ok(Math.abs(canopy.frame.translation.y - 0.79) <= 1e-12, "the canopy under the ferrule");
  });
});

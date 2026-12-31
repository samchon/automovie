import { AutoMovieGeometryTransform } from "@automovie/geometry";
import type { IAutoMovieModelReader } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { requireDrawnFaults } from "../../../executable/cases/internal/requireDrawnFaults";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { prepareStationery } from "../../../internal/test/archetypes/prepareStationery";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { stationerySite } from "../../../internal/test/archetypes/stationerySite";
import { AutoMovieArchetypeFood } from "./AutoMovieArchetypeFood";

const near = (actual: number, expected: number, what: string): void =>
  assert.ok(Math.abs(actual - expected) <= 1e-9, `${what}: ${actual} vs ${expected}`);

/** One part, or the whole food, spans these two places along an axis. */
function spans(
  reader: IAutoMovieModelReader,
  axis: "x" | "y" | "z",
  parts: readonly string[] | undefined,
  [low, high]: readonly [number, number],
  state?: IAutoMovieModelReader.IState,
): void {
  const extent = archetypeExtent(reader, axis, parts, state);
  near(extent.low, low, `${parts ?? "food"} from ${axis}`);
  near(extent.high, high, `${parts ?? "food"} to ${axis}`);
}

describe("AutoMovieArchetypeFood", (): void => {
  test("a loaf is held at one half while the other is torn away from its middle", (): void => {
    const { reader, model } = prepareStationery(AutoMovieArchetypeFood.create({
      kind: "bread", length: 0.3, width: 0.11, height: 0.08, tearTravel: 0.13, mass: 0.6,
    }), true);
    spans(reader, "x", ["half"], [-0.15, 0]);
    spans(reader, "x", ["torn"], [0, 0.15]);
    spans(reader, "y", undefined, [0, 0.08]);
    spans(reader, "z", undefined, [-0.055, 0.055]);
    near(model.properties!.mass, 0.6, "mass");
    near(stationerySite(model, "supportGrip").frame.translation.x, -0.075, "the holding hand");
    const tear = stationerySite(model, "tear");
    near(tear.frame.translation.x, 0.075, "the tearing hand");
    near(AutoMovieGeometryTransform.axis(tear.frame, "x").x, 1, "torn along +X");
    assert.deepEqual([tear.parts, tear.travel], [["torn"], 0.13]);
    const bite = stationerySite(model, "bite").frame;
    near(bite.translation.x, -0.15, "the bite at the held end");
    near(AutoMovieGeometryTransform.axis(bite, "y").x, -1, "bitten from outside");

    const state = { tear: [0.13] };
    spans(reader, "x", ["half"], [-0.15, 0], state);
    spans(reader, "x", ["torn"], [0.13, 0.28], state);
    const posed = requireArchetypeFixture(reader.read({ type: "pose", state }));
    near(stationerySite(posed, "bite").frame.translation.x, -0.15, "the bite stays on the held half");
  });

  test("a drumstick lies on its meat and is held round its bare knuckle", (): void => {
    const { reader, model } = prepareStationery(AutoMovieArchetypeFood.create({
      kind: "drumstick", length: 0.16, diameter: 0.07, mass: 0.25, knuckleLength: 0.05, knuckleDiameter: 0.02,
    }));
    spans(reader, "x", undefined, [-0.08, 0.08]);
    spans(reader, "x", ["knuckle"], [0.03, 0.08]);
    near(archetypeExtent(reader, "y").low, 0, "the meat on the plate");
    near(model.properties!.mass, 0.25, "mass");
    const grip = stationerySite(model, "grip");
    near(grip.frame.translation.x, 0.055, "the middle of the knuckle");
    near(AutoMovieGeometryTransform.axis(grip.frame, "x").x, 1, "the grip along the bone");
    assert.deepEqual([grip.aperture, grip.length], [0.02, 0.05]);
    const bite = stationerySite(model, "bite").frame;
    near(bite.translation.x, -0.08, "the bite at the meat's end");
    near(AutoMovieGeometryTransform.axis(bite, "y").x, -1, "bitten from outside");
  });

  test("an apple stands on its base with its stalk up and is bitten from the front", (): void => {
    const { reader, model } = prepareStationery(AutoMovieArchetypeFood.create({
      kind: "apple", model: "specimen", diameter: 0.09, mass: 0.3, stalkLength: 0.02, stalkDiameter: 0.003,
    }));
    spans(reader, "y", ["flesh"], [0, 0.09]);
    spans(reader, "y", undefined, [0, 0.11]);
    near(model.properties!.mass, 0.3, "mass");
    near(stationerySite(model, "grip").aperture!, 0.09, "the grip round the flesh");
    const bite = stationerySite(model, "bite").frame;
    near(bite.translation.z, 0.045, "the bite on the front");
    near(bite.translation.y, 0.045, "the bite half way up");
    near(AutoMovieGeometryTransform.axis(bite, "y").z, 1, "bitten from outside");
  });

  test.each([
    [{ kind: "apple", model: "medium", diameter: 0.09 }, "diameter"],
    [{ kind: "drumstick", ...AutoMovieArchetypeFood.REFERENCE.drumstick, knuckleLength: 0.12 }, "length"],
    [{ kind: "drumstick", ...AutoMovieArchetypeFood.REFERENCE.drumstick, knuckleDiameter: 0.05 }, "knuckleDiameter"],
  ] satisfies readonly (readonly [AutoMovieArchetypeFood.IParams, string])[])("food tells of sizes that contradict each other: %j", (params, field): void => {
    const faults = requireDrawnFaults(archetypeFamilyCompiler.model.compile(AutoMovieArchetypeFood.create(params, 1)), field);
    assert.ok(faults.some(({ segments }) => segments.includes(field)), JSON.stringify(faults));
  });
});

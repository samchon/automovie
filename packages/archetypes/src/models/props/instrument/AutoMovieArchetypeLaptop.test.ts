import { KEYBOARD_INPUTS } from "../../../executable/cases/internal/KEYBOARD_INPUTS";
import { prepareStationery, stationerySite } from "../../../internal/test/archetypes/prepareStationery";
import { AutoMovieGeometryQuaternion, AutoMovieGeometryVector3 } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IAutoMovieVector3 } from "@automovie/interface";

import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import { AutoMovieArchetypeLaptop } from "./AutoMovieArchetypeLaptop";

/**
 * Apple's MacBook Air M4 (support.apple.com 122209 and 122210): the 13-inch
 * 30.41 by 21.5 cm and 1.24 kg, the 15-inch 34.04 by 23.76 cm and 1.51 kg.
 */
const MODELS = [
  ["air13", 0.3041, 0.215, 1.24],
  ["air15", 0.3404, 0.2376, 1.51],
] satisfies [AutoMovieArchetypeLaptop.Model, number, number, number][];

function near(actual: IAutoMovieVector3, expected: IAutoMovieVector3, label: string): void {
  assert.ok(AutoMovieGeometryVector3.distance(actual, expected) <= 1e-12, `${label}: ${JSON.stringify(actual)} is not ${JSON.stringify(expected)}`);
}

describe("AutoMovieArchetypeLaptop", (): void => {
  test("builds each Air's deck at Apple's footprint and weight, whatever the seed", (): void => {
    for (const [model, width, depth, mass] of MODELS)
      for (const seed of [undefined, 3]) {
        const laptop = prepareStationery(AutoMovieArchetypeLaptop.create({ location: { file: "src/models/props/instrument/AutoMovieArchetypeLaptop.test.ts", line: 30, column: 42 }, ...KEYBOARD_INPUTS.laptop, model }, seed));
        assert.ok(Math.abs(archetypeExtent(laptop.reader, "x", ["base"]).size - width) <= 1e-12, `${model} ${seed} width`);
        assert.ok(Math.abs(archetypeExtent(laptop.reader, "z", ["base"]).size - depth) <= 1e-12, `${model} ${seed} depth`);
        assert.ok(Math.abs(laptop.model.properties!.mass - mass) <= 1e-12, `${model} ${seed} mass`);
      }
  });

  test("leans the screen back from the deck's rear edge at its hinge's stop, centred half a deck depth up the lid", (): void => {
    for (const [model] of MODELS) {
      const laptop = prepareStationery(AutoMovieArchetypeLaptop.create({ location: { file: "src/models/props/instrument/AutoMovieArchetypeLaptop.test.ts", line: 39, column: 40 }, ...KEYBOARD_INPUTS.laptop, model }, 3), true);
      const travel: number = stationerySite(laptop.model, "hinge").travel!;
      assert.equal(travel, KEYBOARD_INPUTS.laptop.opening, `${model} the hinge stops at the stated opening`);
      const open = requireArchetypeFixture(laptop.reader.read({ type: "pose", state: { hinge: [travel] } }));
      const deck = { y: archetypeExtent(laptop.reader, "y", ["base"]), z: archetypeExtent(laptop.reader, "z", ["base"]) };
      const pivot: IAutoMovieVector3 = { x: 0, y: deck.y.high, z: deck.z.low };
      const screen = stationerySite(open, "screen");
      const normal: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(screen.frame.rotation, { x: 0, y: 1, z: 0 });
      assert.ok(Math.abs((Math.acos(normal.y) * 180) / Math.PI - (180 - travel)) <= 1e-9, `${model} the lid stands open by the hinge's whole travel`);
      assert.ok(normal.z > 0, `${model} the screen faces the typist at +Z`);
      const up: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(screen.frame.translation, pivot);
      assert.ok(Math.abs(AutoMovieGeometryVector3.dot(up, normal)) <= 1e-12, `${model} the screen's centre on the lid's face plane through the hinge`);
      assert.ok(Math.abs(AutoMovieGeometryVector3.length(up) - deck.z.size / 2) <= 1e-12, `${model} half a deck depth up the lid`);
      const { display } = AutoMovieArchetypeLaptop.BUILD;
      assert.ok(Math.abs((screen.depth ?? 0) - display.height * deck.z.size) <= 1e-12, `${model} the display's share of a lid as tall as the deck is deep`);
      assert.ok(Math.abs((screen.width ?? 0) - display.width * archetypeExtent(laptop.reader, "x", ["base"]).size) <= 1e-12, `${model} the display's share of the deck's width`);
    }
  });

  test("rests with the lid on the deck and opens without moving the deck's keys, the hinge on the deck's rear top edge", (): void => {
    const shut = prepareStationery(AutoMovieArchetypeLaptop.create({ location: { file: "src/models/props/instrument/AutoMovieArchetypeLaptop.test.ts", line: 56, column: 36 }, ...KEYBOARD_INPUTS.laptop, model: "air13" }), true);
    const hinge = stationerySite(shut.model, "hinge");
    const deck = { y: archetypeExtent(shut.reader, "y", ["base"]), z: archetypeExtent(shut.reader, "z", ["base"]) };
    near(hinge.frame.translation, { x: 0, y: deck.y.high, z: deck.z.low }, "the hinge line");
    near(AutoMovieGeometryQuaternion.rotateVector(hinge.frame.rotation, { x: 0, y: 1, z: 0 }), { x: -1, y: 0, z: 0 }, "against X");
    const open = requireArchetypeFixture(shut.reader.read({ type: "pose", state: { hinge: [hinge.travel!] } }));
    assert.ok(Math.abs(archetypeExtent(shut.reader, "y").size - 0.0113) <= 1e-12);
    assert.equal(shut.model.masses.lid, KEYBOARD_INPUTS.laptop.lidMass);
    const keys = stationerySite(shut.model, "keys");
    for (const key of shut.model.affordances.filter(({ id }) => id.length === 1))
      assert.ok(Math.abs(key.frame.translation.x) + key.width! / 2 <= keys.width! / 2 + 1e-12, key.id);
    for (const id of ["keys", "homeRow", "a", " "] satisfies AutoMovieArchetypeLaptop.Affordance[])
      assert.deepEqual(stationerySite(open, id).frame, stationerySite(shut.model, id).frame, id);
    assert.ok(stationerySite(open, "screen").frame.translation.y > stationerySite(shut.model, "screen").frame.translation.y, "the screen rises");
  });

  test("adds the trackpad and palm rest only when the palm rest is stated", (): void => {
    const plain = prepareStationery(AutoMovieArchetypeLaptop.create({ location: { file: "src/models/props/instrument/AutoMovieArchetypeLaptop.test.ts", line: 74, column: 38 }, ...KEYBOARD_INPUTS.laptop, model: "air13" }));
    assert.equal(plain.model.affordances.some(({ id }) => id === "trackpad"), false);
    assert.equal(plain.model.affordances.some(({ id }) => id === "palmRestSteady"), false);
    const palmRest = { depth: 0.07, trackpadWidth: 0.1, trackpadDepth: 0.055 } as const;
    const rested = prepareStationery(AutoMovieArchetypeLaptop.create({ location: { file: "src/models/props/instrument/AutoMovieArchetypeLaptop.test.ts", line: 78, column: 39 }, ...KEYBOARD_INPUTS.laptop, model: "air13", palmRest }));
    assert.ok(stationerySite(rested.model, "trackpad").frame.translation.z > stationerySite(plain.model, "homeRow").frame.translation.z);
    assert.ok(stationerySite(rested.model, "palmRestSteady").frame.translation.z > stationerySite(plain.model, "homeRow").frame.translation.z);
    for (const { id } of plain.model.affordances.filter((site) => site.id === "keys" || site.id === "homeRow" || site.id.length === 1))
      assert.ok(Math.abs(stationerySite(plain.model, id).frame.translation.z - stationerySite(rested.model, id).frame.translation.z - palmRest.depth) <= 1e-12, `${id} stands behind the palm rest`);
  });
});

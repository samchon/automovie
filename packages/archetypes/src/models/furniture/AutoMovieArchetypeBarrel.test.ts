import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import { prepareStationery } from "../../internal/test/archetypes/prepareStationery";
import { AutoMovieArchetypeUnits } from "../core/AutoMovieArchetypeUnits";
import { AutoMovieArchetypeBarrel } from "./AutoMovieArchetypeBarrel";

const INCH: number = AutoMovieArchetypeUnits.INCH;
const POUND: number = AutoMovieArchetypeUnits.POUND;

describe("AutoMovieArchetypeBarrel", (): void => {
  test("keeps the weight of a drum in its wall, empty or full", (): void => {
    const drum = (contents?: AutoMovieArchetypeBarrel.IContents) =>
      prepareStationery(AutoMovieArchetypeBarrel.create({
        kind: "steelDrum", sizes: "specimen", diameter: 0.58, height: 0.88, mass: 18, wall: 0.001, contents,
      })).model.properties!;
    // A thin cylinder with two heads about its axis: wall m r^2, each head m r^2 / 2.
    const side = 0.88 * 2 * 0.29;
    const heads = 2 * 0.29 * 0.29;
    const shell = 18 * 0.29 * 0.29 * (side + heads / 2) / (side + heads);
    const empty = drum();
    assert.ok(Math.abs(empty.inertia.yy - shell) <= 0.02 * shell, `${empty.inertia.yy} ${shell}`);
    // The filling channel carries the contents separately from the shell.
    assert.deepEqual(drum({ mass: 200 }), empty);
  });

  // Pipeline Packaging's drawings, each with its own height and weight.
  test.each([
    ["DWG20459", 34.75, 38.4],
    ["DWG20443", 35.25, 43],
  ] as const)("builds the steel drum of %s", (model, inches, pounds): void => {
    const drum = prepareStationery(AutoMovieArchetypeBarrel.create({ kind: "steelDrum", model }));
    for (const [name, size, figure] of [
      ["diameter", archetypeExtent(drum.reader, "x").size, 22.5 * INCH],
      ["height", archetypeExtent(drum.reader, "y").size, inches * INCH],
      ["mass", drum.model.properties!.mass, pounds * POUND],
    ] as const)
      assert.ok(Math.abs(size - figure) <= 1e-9, `${name}: ${size} is not ${figure}`);
  });
});

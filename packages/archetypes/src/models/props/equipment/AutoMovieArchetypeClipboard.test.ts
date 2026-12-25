import { prepareStationery } from "../../../internal/test/archetypes/prepareStationery";
import { stationerySite } from "../../../internal/test/archetypes/stationerySite";
import assert from "node:assert/strict";
import { afterAll, describe, test } from "vitest";

import { archetypeBandSweep } from "../../../internal/test/archetypes/archetypeBandSweep";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { assertArchetypeSurface } from "../../../internal/test/archetypes/assertArchetypeSurface";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { AutoMovieArchetypeClipboard } from "./AutoMovieArchetypeClipboard";
import { requireDrawnFaults } from "../../../executable/cases/internal/requireDrawnFaults";

afterAll(() => compiler.close());

type Clipboard = ReturnType<typeof prepareStationery>;

/** Esselte's 56055 and 604037 clipboards: 232 by 349 mm, 3 mm thick, 168 to 190 g. */
const SOURCE: string = "Esselte 56055 and 604037";

describe("AutoMovieArchetypeClipboard", (): void => {
  test("draws a clipboard inside Esselte's size and weight over 200 seeds", (): void => {
    for (const [model, mass] of [["56055", 0.168], ["604037", 0.19]] as const) {
      const board = prepareStationery(AutoMovieArchetypeClipboard.create({ model }));
      // The weight is the sum of the parts' shares, rounded at each of them.
      assert.ok(Math.abs(board.model.properties!.mass - mass) <= 1e-12, model);
    }
    assert.deepEqual(
      archetypeBandSweep.measure(
        [
          { name: "width", minimum: 0.232, maximum: 0.232, source: SOURCE, measure: (d): number => d.width! },
          { name: "length", minimum: 0.349, maximum: 0.349, source: SOURCE, measure: (d): number => d.length! },
          { name: "thickness", minimum: 0.003, maximum: 0.003, source: SOURCE, measure: (d): number => d.thickness! },
          { name: "mass", minimum: 0.168, maximum: 0.19, source: SOURCE, measure: (d): number => d.mass! },
        ],
        (seed: number) =>
          requireArchetypeFixture(
            compiler.model.product(
              AutoMovieArchetypeClipboard.create({}, seed),
              { type: "dimensions" },
            ),
          ),
      ),
      [],
    );
    for (const seed of [0, 1, 2]) {
      const board: Clipboard = prepareStationery(AutoMovieArchetypeClipboard.create({}, seed));
      const d = board.model.dimensions;
      assert.ok(Math.abs(archetypeExtent(board.reader, "x").size - d.width!) <= 1e-9, `${seed} width`);
      assert.ok(Math.abs(archetypeExtent(board.reader, "z").size - d.length!) <= 1e-9, `${seed} length`);
      assert.ok(Math.abs((stationerySite(board.model, "grip").aperture ?? 0) - d.thickness!) <= 1e-9, `${seed} thickness`);
      assert.ok(Math.abs(board.model.properties!.mass - d.mass!) <= 1e-12, `${seed} mass`);
    }
  });

  test("lies flat with its pinch across the far edge and its face on top", (): void => {
    for (const seed of [0, 1, 2]) {
      const board: Clipboard = prepareStationery(AutoMovieArchetypeClipboard.create({ }, seed));
      const grip = stationerySite(board.model, "grip");
      const height = archetypeExtent(board.reader, "y", ["board"]);
      assert.ok(Math.abs(archetypeExtent(board.reader, "y").low) <= 1e-12, `${seed} on Y zero`);
      assert.ok(Math.abs(grip.frame.translation.z - archetypeExtent(board.reader, "z").high) <= 1e-9, `${seed} the far edge`);
      assert.ok(Math.abs((grip.aperture ?? 0) - height.size) <= 1e-9, `${seed} through the board`);
      assert.ok(Math.abs((grip.length ?? 0) - archetypeExtent(board.reader, "x").size) <= 1e-9, `${seed} across the edge`);
      assert.ok(Math.abs(stationerySite(board.model, "face").frame.translation.y - height.high) <= 1e-9, `${seed} the face on top`);
    }
  });

  test("reports an author's size beside a catalogue model", (): void => {
    const result = compiler.model.compile(AutoMovieArchetypeClipboard.create({
      model: "56055",
      size: { width: 0.17, length: 0.23, thickness: 0.004, mass: 0.12 },
    }));
    assert.ok(requireDrawnFaults(result).some(({ segments }) => segments.includes("width")));
  });

  test("lays each model's face flat on the board, its top toward model -Z", (): void => {
    for (const model of ["56055", "604037"] satisfies NonNullable<AutoMovieArchetypeClipboard.IParams["model"]>[])
      for (const seed of [1, 2, 3])
        assertArchetypeSurface(AutoMovieArchetypeClipboard.create({ model }, seed), "face", { x: 0, y: 0, z: -1 });
  });
});

import { prepareStationery } from "../../../internal/test/archetypes/prepareStationery";
import { stationerySite } from "../../../internal/test/archetypes/stationerySite";
import assert from "node:assert/strict";
import { afterAll, describe, test } from "vitest";

import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { assertArchetypeSurface } from "../../../internal/test/archetypes/assertArchetypeSurface";
import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { AutoMovieArchetypeClipboard } from "./AutoMovieArchetypeClipboard";
import { requireDrawnFaults } from "../../../executable/cases/internal/requireDrawnFaults";

afterAll(() => compiler.close());

describe("AutoMovieArchetypeClipboard", (): void => {
  // Esselte's clipboards are 232 by 349 mm and 3 mm thick, and differ in weight.
  test.each([["56055", 0.168], ["604037", 0.19]] as const)("has Esselte's sizes and lies flat, its pinch across the far edge and its face on top: %s", (model, mass): void => {
    const board = prepareStationery(AutoMovieArchetypeClipboard.create({ model }));
    const grip = stationerySite(board.model, "grip");
    const height = archetypeExtent(board.reader, "y", ["board"]);
    for (const [name, size, figure] of [
      ["width", archetypeExtent(board.reader, "x").size, 0.232],
      ["length", archetypeExtent(board.reader, "z").size, 0.349],
      ["thickness", height.size, 0.003],
      ["mass", board.model.properties!.mass, mass],
      ["on Y zero", archetypeExtent(board.reader, "y").low, 0],
      ["the far edge", grip.frame.translation.z, archetypeExtent(board.reader, "z").high],
      ["through the board", grip.aperture!, 0.003],
      ["across the edge", grip.length!, 0.232],
      ["the face on top", stationerySite(board.model, "face").frame.translation.y, height.high],
    ] as const)
      assert.ok(Math.abs(size - figure) <= 1e-12, `${name}: ${size} is not ${figure}`);
  });

  test("reports an author's size beside a catalogue model", (): void => {
    const result = compiler.model.compile(AutoMovieArchetypeClipboard.create({
      model: "56055",
      size: { width: 0.17, length: 0.23, thickness: 0.004, mass: 0.12 },
    }));
    assert.ok(requireDrawnFaults(result).some(({ segments }) => segments.includes("width")));
  });

  test("lays the face flat on the board, its top toward model -Z", (): void => {
    assertArchetypeSurface(AutoMovieArchetypeClipboard.create({ model: "56055" }), "face", { x: 0, y: 0, z: -1 });
  });
});

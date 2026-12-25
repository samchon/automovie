import { STAGE_JACKET_REFERENCE } from "../../../internal/stage-prop-geometry/STAGE_JACKET_REFERENCE";
import type { IAutoMovieModelPublication } from "@automovie/interface";
import { JACKET_INPUTS } from "../../../executable/cases/internal/JACKET_INPUTS";
import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";

import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { inspectArchetypeModel } from "../../../executable/cases/internal/inspectArchetypeModel";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { AutoMovieArchetypeStageJacket } from "./AutoMovieArchetypeStageJacket";
import { requireDrawnFaults } from "../../../executable/cases/internal/requireDrawnFaults";

type Jacket = IAutoMovieModelPublication["model"];

function build(seed: number) {
  return requireArchetypeFixture(compiler.model.compile(AutoMovieArchetypeStageJacket.create({
    ...JACKET_INPUTS, length: 0.48 + 0.03 * seed,
  }, seed)));
}

function box(jacket: Jacket, id: string) {
  const part = jacket.parts.find((candidate): boolean => candidate.id === id);
  if (part?.geometry.type !== "primitive" || part.geometry.shape.type !== "box" || part.transform === null) assert.fail(id);
  return { size: part.geometry.shape, at: part.transform.translation };
}

function figures(jacket: Jacket): { length: number; sleeveLength: number; sleeveWidth: number; zipTravel: number } {
  const { length, sleeveLength, sleeveWidth, zipTravel } = jacket.dimensions;
  assert.ok(length !== undefined && sleeveLength !== undefined && sleeveWidth !== undefined && zipTravel !== undefined);
  return { length, sleeveLength, sleeveWidth, zipTravel };
}

describe("AutoMovieArchetypeStageJacket", (): void => {
  test("hangs the body panels from the sleeves' depth to the hem", (): void => {
    for (const seed of [0, 1, 2]) {
      const publication = build(seed);
    const jacket = publication.model;
      const { length, sleeveLength } = figures(jacket);
      const reader = requireArchetypeFixture(compiler.model.prepare(publication, { tables: ["extent"], sites: [] }));
      for (const id of ["back", "left-front", "right-front", "left-side", "right-side"]) {
        const panel = archetypeExtent(reader, "y", [id]);
        assert.ok(Math.abs(panel.low + length) <= 1e-12, `${seed} ${id}`);
        assert.ok(Math.abs(panel.high + sleeveLength) <= 1e-12, `${seed} ${id}`);
      }
      assert.deepEqual(inspectArchetypeModel(compiler, publication), []);
    }
  });

  test("leaves each sleeve a clear sleeve width between its walls, ending at its exit", (): void => {
    const publication = build(3);
    const jacket = publication.model;
    const { sleeveLength, sleeveWidth } = figures(jacket);
    const reader = requireArchetypeFixture(compiler.model.prepare(publication, {
      tables: ["direction"], sites: ["leftSleeveOpening", "rightSleeveOpening"],
    }));
    for (const side of ["left", "right"] satisfies ("left" | "right")[]) {
      const inner = box(jacket, `${side}-sleeve-inner`);
      const outer = box(jacket, `${side}-sleeve-outer`);
      assert.ok(Math.abs(Math.abs(outer.at.x - inner.at.x) - inner.size.width - sleeveWidth) <= 1e-15, side);
      const exit = jacket.affordances.find(({ id }) => id === side + "SleeveExit")!.frame.translation;
      assert.equal(exit.y, -sleeveLength);
      const through = requireArchetypeFixture(reader.read({
        type: "direction", state: {}, from: { site: side + "SleeveOpening", axis: "z" },
      }));
      assert.ok(Math.abs(through.unit.y + 1) <= 1e-15);
      const seam = box(jacket, side + "-side");
      assert.ok(Math.abs(exit.x) - sleeveWidth / 2 >= Math.abs(seam.at.x) + seam.size.width / 2 - 1e-15);
      assert.ok(Math.abs(exit.x - (inner.at.x + outer.at.x) / 2) <= 1e-15, side);
    }
  });

  test("runs the zip pull up the closure path by the zip's travel", (): void => {
    const publication = build(4);
    const jacket = publication.model;
    const { zipTravel } = figures(jacket);
    const zip = jacket.affordances.find(({ id }) => id === "zip")!;
    const path = box(jacket, "closurePath");
    assert.equal(zip.travel, zipTravel);
    assert.ok(Math.abs(path.at.y - path.size.height / 2 - (zip.frame.translation.y - STAGE_JACKET_REFERENCE.zipStop)) <= 1e-15);
    assert.ok(Math.abs(path.at.y + path.size.height / 2 - (zip.frame.translation.y + zipTravel + STAGE_JACKET_REFERENCE.zipStop)) <= 1e-15);
    const reader = requireArchetypeFixture(compiler.model.prepare(publication, {
      tables: ["pose"], sites: ["zip"],
    }));
    const end = requireArchetypeFixture(reader.read({ type: "pose", state: { zip: [zipTravel] } }));
    const pull = end.parts.find(({ id }) => id === "zipPull")!;
    assert.ok(Math.abs(pull.transform!.translation.y - zip.frame.translation.y - zipTravel) <= 1e-15);
    assert.ok(end.affordances.find(({ id }) => id === "zip")!.frame.translation.y > zip.frame.translation.y);
    requireDrawnFaults(reader.read({ type: "pose", state: { zip: [zipTravel + 0.001] } }));
  });

  test("reports zipper stops beyond the hem", () => {
    const faulty = compiler.model.compile(AutoMovieArchetypeStageJacket.create({
      ...JACKET_INPUTS, zipTravel: 0.4,
    }));
    requireDrawnFaults(faulty);
  });
});

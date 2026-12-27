import type { IAutoMovieModelPublication } from "@automovie/interface";
import assert from "node:assert/strict";
import { beforeAll, describe, test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { inspectArchetypeModel } from "../../../executable/cases/internal/inspectArchetypeModel";
import { JACKET_INPUTS } from "../../../executable/cases/internal/JACKET_INPUTS";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { assertArchetypeFault } from "../../../internal/test/archetypes/assertArchetypeFault";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeStageJacket } from "./AutoMovieArchetypeStageJacket";

const { length, sleeveLength, sleeveWidth, zipTravel } = JACKET_INPUTS;
/** The track runs on past the pull by this much at each end. */
const ZIP_STOP = 0.015;

describe("AutoMovieArchetypeStageJacket", (): void => {
  let publication: IAutoMovieModelPublication;
  beforeAll(() => {
    publication = requireArchetypeFixture(
      compiler.model.compile(
        AutoMovieArchetypeStageJacket.create({
          ...JACKET_INPUTS,
          zipStop: ZIP_STOP,
        }),
      ),
    );
  });

  function box(id: string) {
    const part = publication.model.parts.find((candidate) => candidate.id === id);
    if (
      part?.geometry.type !== "primitive" ||
      part.geometry.shape.type !== "box" ||
      part.transform === null
    )
      assert.fail(id);
    return { size: part.geometry.shape, at: part.transform.translation };
  }

  test("hangs the body panels from the sleeves' depth to the hem", (): void => {
    const reader = requireArchetypeFixture(
      compiler.model.prepare(publication, { tables: ["extent"], sites: [] }),
    );
    for (const id of [
      "back",
      "left-front",
      "right-front",
      "left-side",
      "right-side",
    ]) {
      const panel = archetypeExtent(reader, "y", [id]);
      assert.ok(Math.abs(panel.low + length) <= 1e-12, id);
      assert.ok(Math.abs(panel.high + sleeveLength) <= 1e-12, id);
    }
    assert.deepEqual(inspectArchetypeModel(compiler, publication), []);
  });

  test("leaves each sleeve a clear sleeve width between its walls, ending at its exit", (): void => {
    const reader = requireArchetypeFixture(
      compiler.model.prepare(publication, {
        tables: ["direction"],
        sites: ["leftSleeveMouth", "rightSleeveMouth"],
      }),
    );
    for (const side of ["left", "right"] as const) {
      const inner = box(`${side}-sleeve-inner`);
      const outer = box(`${side}-sleeve-outer`);
      assert.ok(
        Math.abs(
          Math.abs(outer.at.x - inner.at.x) - inner.size.width - sleeveWidth,
        ) <= 1e-15,
        side,
      );
      const exit = publication.model.affordances.find(
        ({ id }) => id === `${side}SleeveExit`,
      )!.frame.translation;
      assert.equal(exit.y, -sleeveLength);
      const through = requireArchetypeFixture(
        reader.read({
          type: "direction",
          state: {},
          from: { site: `${side}SleeveMouth`, axis: "z" },
        }),
      );
      assert.ok(Math.abs(through.unit.y + 1) <= 1e-15);
      const seam = box(`${side}-side`);
      assert.ok(
        Math.abs(exit.x) - sleeveWidth / 2 >=
          Math.abs(seam.at.x) + seam.size.width / 2 - 1e-15,
      );
      assert.ok(
        Math.abs(exit.x - (inner.at.x + outer.at.x) / 2) <= 1e-15,
        side,
      );
    }
  });

  test("runs the zip pull up the closure path from one stop to the other", (): void => {
    const zip = publication.model.affordances.find(({ id }) => id === "zip")!;
    const path = box("closurePath");
    const reader = requireArchetypeFixture(
      compiler.model.prepare(publication, { tables: ["pose"], sites: ["zip"] }),
    );
    const end = requireArchetypeFixture(
      reader.read({ type: "pose", state: { zip: [zipTravel] } }),
    );
    const pull = end.parts.find(({ id }) => id === "zipPull")!.transform!;
    const low = path.at.y - path.size.height / 2;
    const high = path.at.y + path.size.height / 2;
    assert.ok(Math.abs(zip.frame.translation.y - low - ZIP_STOP) <= 1e-15);
    assert.ok(Math.abs(high - pull.translation.y - ZIP_STOP) <= 1e-15);
  });

  test("reports zipper stops beyond the hem", () => {
    assertArchetypeFault(
      AutoMovieArchetypeStageJacket.create({ ...JACKET_INPUTS, zipTravel: 0.4 }),
      "Leave the collar and the track beyond each zipper stop.",
    );
  });
});

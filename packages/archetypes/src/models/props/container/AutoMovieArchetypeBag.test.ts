import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieCompilerLocation } from "@automovie/interface";

import { CONTAINER_INPUTS } from "../../../executable/cases/internal/CONTAINER_INPUTS";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { archetypeBandSweep } from "../../../internal/test/archetypes/archetypeBandSweep";
import { archetypeDrawOnce } from "../../../internal/test/archetypes/archetypeDrawOnce";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { AutoMovieArchetypeBag } from "./AutoMovieArchetypeBag";
import { requireDrawnFaults } from "../../../executable/cases/internal/requireDrawnFaults";

type Kind = "suitcase" | "briefcase" | "toolbox" | "handbag" | "duffel";

const compiler = new AutoMovieCompiler();
const LOCATION: IAutoMovieCompilerLocation = {
  file: "src/models/props/container/AutoMovieArchetypeBag.test.ts",
  line: 1,
  column: 1,
};

const STANLEY: string = "Stanley STST1-75520";
const LONGCHAMP: string = "Longchamp Le Pliage M";

const bag = archetypeDrawOnce((kind: Kind, seed: number) => {
  const publication = requireArchetypeFixture(
    compiler.model.compile(
      AutoMovieArchetypeBag.create(
        { location: LOCATION, ...CONTAINER_INPUTS.bag[kind] },
        seed,
      ),
    ),
  );
  const reader = requireArchetypeFixture(
    compiler.model.prepare(publication, { tables: ["extent"], sites: [] }),
  );
  return { publication, reader };
});

/** The body part's size along one axis. */
function body(kind: Kind, axis: "x" | "y" | "z"): (seed: number) => number {
  return (seed: number): number =>
    archetypeExtent(bag(kind, seed).reader, axis, ["body"]).size;
}

describe("AutoMovieArchetypeBag", (): void => {
  test("draws published toolbox and handbag dimensions inside cited maker bands", (): void => {
    assert.deepEqual(
      archetypeBandSweep(
        (
          [
            ["toolbox width", 0.482, 0.482, STANLEY, body("toolbox", "x")],
            ["toolbox height", 0.25, 0.25, STANLEY, body("toolbox", "y")],
            ["toolbox depth", 0.254, 0.254, STANLEY, body("toolbox", "z")],
            ["handbag width", 0.3, 0.3, LONGCHAMP, body("handbag", "x")],
            ["handbag height", 0.28, 0.28, LONGCHAMP, body("handbag", "y")],
            ["handbag depth", 0.2, 0.2, LONGCHAMP, body("handbag", "z")],
          ] satisfies [string, number, number, string, (s: number) => number][]
        ).map(([name, minimum, maximum, source, measure]) => ({
          name,
          minimum,
          maximum,
          source,
          measure,
        })),
      ),
      [],
    );
  });

  test("reports bags missing required authored dimensions or mass", (): void => {
    const missing = compiler.model.compile(
      AutoMovieArchetypeBag.create({ location: LOCATION, kind: "suitcase" }, 1),
    );
    requireDrawnFaults(missing);
  });

  test("raises a cased bag's 11.5 cm handle 5 cm over the body, framed at the bar", (): void => {
    for (const kind of [
      "suitcase",
      "briefcase",
      "toolbox",
      "duffel",
    ] satisfies Kind[])
      for (const seed of [0, 1, 2]) {
        const made = bag(kind, seed);
        const handle = made.publication.model.affordances.find(
          (site) => site.id === "handle",
        )!;
        const bar = archetypeExtent(made.reader, "y", ["handle"]);
        assert.ok(
          Math.abs(handle.length! - 0.115) <= 1e-9,
          `${kind}@${seed} length`,
        );
        const radius = handle.aperture! / 2;
        assert.ok(
          Math.abs(
            handle.frame.translation.y -
              radius -
              archetypeExtent(made.reader, "y", ["body"]).high -
              0.05,
          ) <= 1e-9,
          `${kind}@${seed} clearance`,
        );
        assert.ok(
          Math.abs(handle.frame.translation.y + radius - bar.high) <= 1e-9,
          `${kind}@${seed} frame`,
        );
      }
  });

  test("tops a handbag's 11.5 cm handle at its authored drop", (): void => {
    for (const seed of [0, 1, 2]) {
      const made = bag("handbag", seed);
      const handle = made.publication.model.affordances.find(
        (site) => site.id === "handle",
      )!;
      assert.ok(Math.abs(handle.length! - 0.115) <= 1e-9, `${seed} length`);
      const drop: number =
        archetypeExtent(made.reader, "y", ["handle"]).high -
        archetypeExtent(made.reader, "y", ["body"]).high;
      assert.ok(
        Math.abs(drop - made.publication.model.dimensions.handleDrop!) <= 1e-9,
        `${seed} drop`,
      );
    }
  });
});

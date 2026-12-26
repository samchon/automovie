import assert from "node:assert/strict";
import { afterAll, describe, test } from "vitest";

import { AutoMovieCompiler } from "@automovie/compiler";

import { CONTAINER_INPUTS } from "../../../executable/cases/internal/CONTAINER_INPUTS";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { archetypeBandSweep } from "../../../internal/test/archetypes/archetypeBandSweep";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { AutoMovieArchetypeBag } from "./AutoMovieArchetypeBag";
import { requireDrawnFaults } from "../../../executable/cases/internal/requireDrawnFaults";

type Kind = "suitcase" | "briefcase" | "toolbox" | "handbag" | "duffel";

const compiler = new AutoMovieCompiler({ capacity: 32 * 1024 * 1024 });
afterAll(() => compiler.close());
const STANLEY: string = "Stanley STST1-75520";
const LONGCHAMP: string = "Longchamp Le Pliage M";

function bag(kind: Kind, seed: number) {
  const publication = requireArchetypeFixture(
    compiler.model.compile(
      AutoMovieArchetypeBag.create(
        { ...CONTAINER_INPUTS.bag[kind] },
        seed,
      ),
    ),
  );
  const reader = requireArchetypeFixture(
    compiler.model.prepare(publication, { tables: ["extent"], sites: [] }),
  );
  return { publication, reader };
}

function bagDimensions(kind: Kind, seed: number) {
  return requireArchetypeFixture(
    compiler.model.product(
      AutoMovieArchetypeBag.create(
        { ...CONTAINER_INPUTS.bag[kind] },
        seed,
      ),
      { type: "dimensions" },
    ),
  );
}

describe("AutoMovieArchetypeBag", (): void => {
  test("draws published toolbox and handbag dimensions inside cited maker bands", (): void => {
    assert.deepEqual(
      archetypeBandSweep.verify(
        [
          { name: "toolbox width", minimum: 0.482, maximum: 0.482, source: STANLEY, drawn: ({ toolbox }) => toolbox.width!, measure: ({ toolbox }) => archetypeExtent(toolbox.reader, "x", ["body"]).size },
          { name: "toolbox height", minimum: 0.25, maximum: 0.25, source: STANLEY, drawn: ({ toolbox }) => toolbox.height!, measure: ({ toolbox }) => archetypeExtent(toolbox.reader, "y", ["body"]).size },
          { name: "toolbox depth", minimum: 0.254, maximum: 0.254, source: STANLEY, drawn: ({ toolbox }) => toolbox.depth!, measure: ({ toolbox }) => archetypeExtent(toolbox.reader, "z", ["body"]).size },
          { name: "handbag width", minimum: 0.3, maximum: 0.3, source: LONGCHAMP, drawn: ({ handbag }) => handbag.width!, measure: ({ handbag }) => archetypeExtent(handbag.reader, "x", ["body"]).size },
          { name: "handbag height", minimum: 0.28, maximum: 0.28, source: LONGCHAMP, drawn: ({ handbag }) => handbag.height!, measure: ({ handbag }) => archetypeExtent(handbag.reader, "y", ["body"]).size },
          { name: "handbag depth", minimum: 0.2, maximum: 0.2, source: LONGCHAMP, drawn: ({ handbag }) => handbag.depth!, measure: ({ handbag }) => archetypeExtent(handbag.reader, "z", ["body"]).size },
        ],
        {
          draw: (seed: number) => ({
            toolbox: bagDimensions("toolbox", seed),
            handbag: bagDimensions("handbag", seed),
          }),
          produce: (seed: number) => ({
            toolbox: bag("toolbox", seed),
            handbag: bag("handbag", seed),
          }),
        },
      ),
      [],
    );
  });

  test("reports bags missing required authored dimensions or mass", (): void => {
    const missing = compiler.model.compile(
      AutoMovieArchetypeBag.create({ kind: "suitcase" }, 1),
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
          (site) => site.id === "grip",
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
        (site) => site.id === "grip",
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

import assert from "node:assert/strict";
import { afterAll, describe, test } from "vitest";

import { AutoMovieCompiler } from "@automovie/compiler";

import { CONTAINER_INPUTS } from "../../../executable/cases/internal/CONTAINER_INPUTS";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { AutoMovieArchetypeBag } from "./AutoMovieArchetypeBag";
import { requireDrawnFaults } from "../../../executable/cases/internal/requireDrawnFaults";

type Kind = "suitcase" | "briefcase" | "toolbox" | "handbag" | "duffel";

const compiler = new AutoMovieCompiler({ capacity: 32 * 1024 * 1024 });
afterAll(() => compiler.close());

function bag(kind: Kind) {
  const publication = requireArchetypeFixture(
    compiler.model.compile(AutoMovieArchetypeBag.create({ ...CONTAINER_INPUTS.bag[kind] }, 1)),
  );
  const reader = requireArchetypeFixture(
    compiler.model.prepare(publication, { tables: ["extent"], sites: [] }),
  );
  return { publication, reader };
}

describe("AutoMovieArchetypeBag", (): void => {
  // Stanley STST1-75520 and Longchamp Le Pliage M, metres.
  test.each([
    ["toolbox", 0.482, 0.25, 0.254],
    ["handbag", 0.3, 0.28, 0.2],
  ] as const)("has its maker's sizes: %s", (kind, width, height, depth): void => {
    const { reader } = bag(kind);
    for (const [axis, figure] of [["x", width], ["y", height], ["z", depth]] as const) {
      const { size } = archetypeExtent(reader, axis, ["body"]);
      assert.ok(Math.abs(size - figure) <= 1e-9, `${axis}: ${size} is not ${figure}`);
    }
  });

  test("reports bags missing required authored dimensions or mass", (): void => {
    const missing = compiler.model.compile(
      AutoMovieArchetypeBag.create({ kind: "suitcase" }, 1),
    );
    requireDrawnFaults(missing);
  });

  test.each(["suitcase", "briefcase", "toolbox", "duffel"] as const)("raises the 11.5 cm handle 5 cm over the body, framed at the bar: %s", (kind): void => {
    const made = bag(kind);
    const handle = made.publication.model.affordances.find((site) => site.id === "grip")!;
    assert.ok(Math.abs(handle.length! - 0.115) <= 1e-9, "length");
    const radius = handle.aperture! / 2;
    const middle = handle.frame.translation.y;
    assert.ok(Math.abs(middle - radius - archetypeExtent(made.reader, "y", ["body"]).high - 0.05) <= 1e-9, "clearance");
    assert.ok(Math.abs(middle + radius - archetypeExtent(made.reader, "y", ["handle"]).high) <= 1e-9, "frame");
  });

  test("tops a handbag's 11.5 cm handle at its authored drop", (): void => {
    const made = bag("handbag");
    const handle = made.publication.model.affordances.find((site) => site.id === "grip")!;
    assert.ok(Math.abs(handle.length! - 0.115) <= 1e-9, "length");
    const drop: number =
      archetypeExtent(made.reader, "y", ["handle"]).high - archetypeExtent(made.reader, "y", ["body"]).high;
    assert.ok(Math.abs(drop - CONTAINER_INPUTS.bag.handbag.handleDrop) <= 1e-9, "drop");
  });
});

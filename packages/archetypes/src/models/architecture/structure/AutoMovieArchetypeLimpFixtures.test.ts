import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeHandhold } from "./AutoMovieArchetypeHandhold";
import { AutoMovieArchetypeRopeStanchions } from "./AutoMovieArchetypeRopeStanchions";
import { AutoMovieArchetypeSandbag } from "./AutoMovieArchetypeSandbag";

const location = {
  file: "src/models/architecture/structure/AutoMovieArchetypeLimpFixtures.test.ts",
  line: 1,
  column: 1,
} as const;

describe("fixtures that hang or give", (): void => {
  test("a sandbag sags by its channel only where its author states how far", (): void => {
    const bag = { location, length: 0.55, height: 0.14, width: 0.33, edge: 0.04, mass: 22 };
    assert.equal(AutoMovieArchetypeSandbag.create(bag).bends, undefined);
    const limp = AutoMovieArchetypeSandbag.create({ ...bag, sag: 0.1 });
    assert.deepEqual(limp.rig!.channels!.map(({ id, unit, rest }) => [id, unit, rest]), [
      ["sandbagSag", "m", 0],
    ]);
    const { model } = requireArchetypeFixture(compiler.model.compile(limp));
    assert.equal(model.dimensions.sag, 0.1);
    const top = model.affordances.find(({ id }) => id === "top")!;
    assert.ok(Math.abs(top.frame.translation.y - 0.14) < 1e-9, "straight at rest");
  });

  test("a rope of measured matter is fast to both posts and limp between them", (): void => {
    const set = {
      location, length: 1.8, height: 1, post: 0.07, base: 0.37, ropeDiameter: 0.04,
      plate: 0.03, mass: 20, sag: 0.25,
    };
    const matter = { stretch: null, bend: 0.0004, twist: 0.0002, damping: 0.9, source: "test" };
    const rope = (declaration: ReturnType<typeof AutoMovieArchetypeRopeStanchions.create>) =>
      declaration.parts.find(({ id }) => id === "rope")!;
    assert.equal(rope(AutoMovieArchetypeRopeStanchions.create(set)).yields, undefined);
    const limp = AutoMovieArchetypeRopeStanchions.create({ ...set, matter });
    assert.deepEqual(rope(limp).yields, {
      type: "cord", matter, held: ["leftEnd", "rightEnd"],
    });
    const { model } = requireArchetypeFixture(compiler.model.compile(limp));
    for (const [id, x] of [["leftEnd", 0.9 - 0.035], ["rightEnd", 0.035 - 0.9]] as const) {
      const end = model.affordances.find((site) => site.id === id)!.frame.translation;
      assert.ok(Math.abs(end.x - x) < 1e-3 && Math.abs(end.y - 0.98) < 1e-9, id);
    }
  });

  test("a strap's loop hangs on the last link of its tape", (): void => {
    const declaration = AutoMovieArchetypeHandhold.create({
      location, kind: "strap", sizes: "specimen", height: 1.9, diameter: 0.035, length: 0.5,
      mass: 0.12, run: 0.4, tape: 0.025,
    });
    const { model } = requireArchetypeFixture(compiler.model.compile(declaration));
    const strap = model.affordances.find(({ id }) => id === "strap")!;
    assert.match(String(strap.rides), /^tape\d+$/);
    assert.ok(Math.abs(strap.frame.translation.y - 1.4) < 1e-9, "straight at rest");
  });
});

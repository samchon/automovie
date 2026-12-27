import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMoviePartUse } from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { AutoMovieArchetypePart as A } from "../core/AutoMovieArchetypePart";

import { BLADE_PROP_INPUTS } from "../../executable/cases/internal/BLADE_PROP_INPUTS";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import { prepareArchetype } from "../../internal/test/archetypes/prepareArchetype";
import { AutoMovieArchetypePolearm } from "./AutoMovieArchetypePolearm";

const compiler = new AutoMovieCompiler({ capacity: 32 * 1024 * 1024 });
afterAll(() => compiler.close());
test("brings a lance's tip to the Pattern 1894's overall 2.76 m whatever head length is authored", (): void => {
  for (const headLength of [0.207, 0.24, 0.277]) {
    const publication = requireArchetypeFixture(
      compiler.model.compile(
        AutoMovieArchetypePolearm.create(
          {
            ...BLADE_PROP_INPUTS.polearm.lance,
            headLength,
          },
          1,
        ),
      ),
    );
    const tip = publication.model.affordances.find((site) => site.id === "tip")!;
    assert.ok(
      Math.abs(tip.frame.translation.y - 2.76) <= 1e-12,
      `${headLength}`,
    );
  }
});

test("grips a lance behind its centre of mass, so its steel head carries the point ahead of the couching hand", (): void => {
  const publication = requireArchetypeFixture(
    compiler.model.compile(
      AutoMovieArchetypePolearm.create({
        ...BLADE_PROP_INPUTS.polearm.lance,
      }),
    ),
  );
  const grip = publication.model.affordances.find((site) => site.id === "grip")!;
  assert.ok(
    grip.frame.translation.y < publication.model.properties!.centerOfMass.y,
  );
});

// The Met's and Museum Wales' spearheads, each on a stated spear of 2 kg.
test.each([["met1989", 0.54], ["walesIron", 0.362]] as const)("mounts the head of %s", (named, headLength): void => {
  const { model, reader } = prepareArchetype(
    AutoMovieArchetypePolearm.create({ ...BLADE_PROP_INPUTS.polearm.spear, model: named, mass: 2 }),
    { tables: ["extent"], sites: [] },
  );
  assert.ok(Math.abs(archetypeExtent(reader, "y", ["head", "socket"]).size - headLength) <= 1e-6, "head");
  assert.ok(Math.abs(model.properties!.mass - 2) <= 1e-6, "mass");
});

test("declares pure part variants", () => {
  const session: AutoMovieCompiler = new AutoMovieCompiler();
  const changes = (root: IAutoMoviePartUse): boolean =>
    requireArchetypeFixture(session.update(A.model("polearm-part", root)));
  const make = (params?: AutoMovieArchetypePolearm.IPartParams): IAutoMoviePartUse =>
    A.use(AutoMovieArchetypePolearm.part(params));
  try {
    requireArchetypeFixture(session.add(A.model("polearm-part", make())));
    assert.equal(changes(make()), false);
    for (const next of [
      () => make({ kind: "staff" }),
      () => make({ kind: "lance", shaftLength: 2.6 }),
    ]) {
      assert.equal(changes(next()), true);
      assert.equal(changes(next()), false);
    }
  } finally {
    session.close();
  }
});

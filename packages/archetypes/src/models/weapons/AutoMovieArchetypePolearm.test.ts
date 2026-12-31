import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import { assertPartDualDetail } from "../../internal/test/archetypes/assertPartDualDetail";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypePart } from "../core/AutoMovieArchetypePart";
import { AutoMovieArchetypePolearm } from "./AutoMovieArchetypePolearm";

const compiler = new AutoMovieCompiler({ capacity: 32 * 1024 * 1024 });
afterAll(() => compiler.close());

test("brings a lance's tip to the Pattern 1894's overall 2.76 m whatever head length is authored", (): void => {
  for (const headLength of [0.207, 0.24, 0.277]) {
    const publication = requireArchetypeFixture(
      compiler.model.compile(
        AutoMovieArchetypePart.model(
          `lance-${headLength}`,
          AutoMovieArchetypePart.use(AutoMovieArchetypePolearm.part({ kind: "lance", headLength }), { seed: 1 }),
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
  const lance = AutoMovieArchetypePolearm.part({ kind: "lance" });
  const publication = requireArchetypeFixture(
    compiler.model.compile(AutoMovieArchetypePart.model("lance", AutoMovieArchetypePart.use(lance))),
  );
  const grip = publication.model.affordances.find((site) => site.id === "grip")!;
  assert.ok(
    grip.frame.translation.y < publication.model.properties!.centerOfMass.y,
  );
  assertPartDualDetail({ lance });
});

// The Met's and Museum Wales' spearheads, each on a stated spear of 2 kg.
test.each([["met1989", 0.54], ["walesIron", 0.362]] as const)(
  "mounts the head of %s",
  (named, headLength): void => {
    const spear = AutoMovieArchetypePolearm.part({
      kind: "spear",
      model: named,
      kg: 2,
    });
    const publication = requireArchetypeFixture(
      compiler.model.compile(AutoMovieArchetypePart.model(`spear-${named}`, AutoMovieArchetypePart.use(spear))),
    );
    const reader = requireArchetypeFixture(
      compiler.model.prepare(publication, { tables: ["extent"], sites: [] }),
    );
    const headParts = publication.model.parts
      .filter(({ id, name }) => {
        const key = name ?? id;
        return key.includes("head") || key.includes("socket");
      })
      .map(({ id }) => id);
    assert.ok(headParts.length > 0, `${named} head parts`);
    assert.ok(
      Math.abs(archetypeExtent(reader, "y", headParts).size - headLength) <= 1e-6,
      "head",
    );
    assert.ok(Math.abs(publication.model.properties!.mass - 2) <= 1e-6, "mass");
    assertPartDualDetail({ spear });
  },
);

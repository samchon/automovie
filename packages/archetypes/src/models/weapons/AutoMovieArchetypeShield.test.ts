import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMoviePartUse } from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { AutoMovieArchetypePart as A } from "../core/AutoMovieArchetypePart";

import { BLADE_PROP_INPUTS } from "../../executable/cases/internal/BLADE_PROP_INPUTS";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import { AutoMovieArchetypeUnits } from "../core/AutoMovieArchetypeUnits";
import { assertArchetypeDetail } from "../../internal/test/archetypes/assertArchetypeDetail";
import { prepareArchetype } from "../../internal/test/archetypes/prepareArchetype";
import { AutoMovieArchetypeShield } from "./AutoMovieArchetypeShield";

const compiler = new AutoMovieCompiler({ capacity: 32 * 1024 * 1024 });
afterAll(() => compiler.close());
const KINDS: readonly AutoMovieArchetypeShield.Kind[] = [
  "buckler",
  "round",
  "strapped",
];

test("sets a centre grip against the board's back and a strapped one a hand's room off it", (): void => {
  const room = AutoMovieArchetypeShield.REFERENCE.strapped.gripRoom!;
  for (const kind of KINDS) {
    const publication = requireArchetypeFixture(
      compiler.model.compile(
        AutoMovieArchetypeShield.create(
          { ...BLADE_PROP_INPUTS.shield[kind] },
          1,
        ),
      ),
    );
    const reader = requireArchetypeFixture(
      compiler.model.prepare(publication, { tables: ["extent"], sites: [] }),
    );
    assert.ok(
      Math.abs(
        archetypeExtent(reader, "z", ["grip"]).high +
          (kind === "strapped" ? room : 0) -
          archetypeExtent(reader, "z", ["board"]).low,
      ) <= 1e-12,
      kind,
    );
  }
});

test("slings the shield from behind its backmost grip or strap", (): void => {
  for (const kind of KINDS) {
    const publication = requireArchetypeFixture(
      compiler.model.compile(
        AutoMovieArchetypeShield.create(
          { ...BLADE_PROP_INPUTS.shield[kind] },
          4,
        ),
      ),
    );
    const reader = requireArchetypeFixture(
      compiler.model.prepare(publication, { tables: ["extent"], sites: [] }),
    );
    const slung = publication.model.affordances.find(
      (site) => site.id === "slung",
    )!;
    assert.ok(
      slung.frame.translation.z <= archetypeExtent(reader, "z").low + 1e-12,
      kind,
    );
  }
});

// The Wallace Collection's bucklers, inches, pounds and ounces.
test.each([["a315", 17.5, 3, 7], ["a316", 20.75, 3, 13]] as const)("has the diameter and weight of %s", (named, inches, pounds, ounces): void => {
  const { INCH, OUNCE, POUND } = AutoMovieArchetypeUnits;
  const { model, reader } = prepareArchetype(
    AutoMovieArchetypeShield.create({ kind: "buckler", model: named }),
    { tables: ["extent"], sites: [] },
  );
  assert.ok(Math.abs(archetypeExtent(reader, "y", ["board"]).size - inches * INCH) <= 1e-6, "diameter");
  assert.ok(Math.abs(model.properties!.mass - pounds * POUND - ounces * OUNCE) <= 1e-6, "mass");
});

for (const [kind, seed] of [
  ["buckler", 1],
  ["round", 4],
  ["strapped", 5],
] as const)
  test(`contoured bar spans the hand hole or the grip posts (${kind})`, () => {
    const params = BLADE_PROP_INPUTS.shield[kind];
    const low = AutoMovieArchetypeShield.create({ ...params, detail: "low" }, seed);
    assert.deepEqual(low, AutoMovieArchetypeShield.create(params, seed));
    const high = AutoMovieArchetypeShield.create({ ...params, detail: "high" }, seed);
    assertArchetypeDetail(low, high);
    const { dimensions, parts } = prepareArchetype(high).model;
    const geometry = parts.find(({ id }) => id === "grip")!.geometry;
    assert.ok(geometry.type === "mesh");
    const values = Array.from(geometry.mesh.positions).filter((_, i) => i % 3 === 1);
    const span: number = Math.max(...values) - Math.min(...values);
    assert.ok(Math.abs(span - (dimensions.gripLength!)) <= 1e-12);
  });

test("declares pure part variants", () => {
  const session: AutoMovieCompiler = new AutoMovieCompiler();
  const changes = (root: IAutoMoviePartUse): boolean =>
    requireArchetypeFixture(session.update(A.model("shield-part", root)));
  const make = (params?: AutoMovieArchetypeShield.IPartParams): IAutoMoviePartUse =>
    A.use(AutoMovieArchetypeShield.part(params));
  try {
    requireArchetypeFixture(session.add(A.model("shield-part", make())));
    assert.equal(changes(make()), false);
    for (const next of [
      () => make({ kind: "buckler", edge: "plain" }),
      () => make({ kind: "strapped", edge: "bound" }),
    ]) {
      assert.equal(changes(next()), true);
      assert.equal(changes(next()), false);
    }
  } finally {
    session.close();
  }
});

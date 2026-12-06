import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieArchetypeMaterial } from "../../core/AutoMovieArchetypeMaterial";
import { frictionMaterialArchetype } from "./frictionMaterialArchetype";

test("reads OpenStax Table 6.1's coefficients in either order of the pair", (): void => {
  // OpenStax University Physics, Table 6.1: rubber on dry concrete 1.0 / 0.7,
  // steel on steel (dry) 0.6 / 0.3, steel on ice 0.04 / 0.02.
  for (const [a, b, statics, kinetic] of [
    ["concrete", "rubber", 1, 0.7],
    ["steel", "steel", 0.6, 0.3],
    ["ice", "steel", 0.04, 0.02],
  ] satisfies [AutoMovieArchetypeMaterial.Kind, AutoMovieArchetypeMaterial.Kind, number, number][]) {
    const row: AutoMovieArchetypeMaterial.IFriction = frictionMaterialArchetype(a, b, "sample");
    assert.equal(row.static, statics);
    assert.equal(row.kinetic, kinetic);
    assert.equal(frictionMaterialArchetype(b, a, "sample"), row);
  }
});

test("refuses a pair no source measured, keyed in sorted order", (): void => {
  assert.throws(() => frictionMaterialArchetype("stone", "glass", "sample"), {
    name: "AutoMovieArchetypeRefusal",
    archetype: "sample",
    axis: "friction",
    value: "glass/stone",
  });
});

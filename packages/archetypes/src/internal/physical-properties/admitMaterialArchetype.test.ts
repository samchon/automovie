import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieArchetypeMaterial } from "../../core/AutoMovieArchetypeMaterial";
import { AutoMovieArchetypeRefusal } from "../../core/AutoMovieArchetypeRefusal";
import { admitMaterialArchetype } from "./admitMaterialArchetype";

test("admits a declared catalogue material", (): void => {
  for (const material of ["rubber", "steel", "composite"] satisfies AutoMovieArchetypeMaterial.Kind[])
    assert.equal(admitMaterialArchetype(material, "sample"), material);
});

test("refuses an undeclared material and lists every catalogue kind", (): void => {
  assert.throws(() => admitMaterialArchetype(undefined, "sample"), (error: unknown): boolean => {
    const refusal = error as AutoMovieArchetypeRefusal;
    assert.ok(refusal instanceof AutoMovieArchetypeRefusal);
    assert.equal(refusal.archetype, "sample");
    assert.equal(refusal.axis, "material");
    assert.equal(refusal.value, undefined);
    const kinds: Record<AutoMovieArchetypeMaterial.Kind, true> = {
      rubber: true, wood: true, steel: true, leather: true, teflon: true, sole: true,
      hoof: true, ice: true, concrete: true, asphalt: true, stone: true, brick: true,
      glass: true, ceramic: true, plastic: true, paper: true, fabric: true, foam: true,
      skin: true, wax: true, food: true, aluminium: true, lead: true, iron: true,
      composite: true, felt: true,
    };
    assert.deepEqual(refusal.feasible, { kind: "alternatives", values: Object.keys(kinds) });
    return true;
  });
});

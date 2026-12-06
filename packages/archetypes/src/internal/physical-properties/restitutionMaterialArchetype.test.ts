import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { restitutionMaterialArchetype } from "./restitutionMaterialArchetype";

test("states no restitution unless one is given", (): void => {
  assert.equal(restitutionMaterialArchetype("rubber", undefined, "sample"), null);
});

test("admits a ratio from zero through one, both ends included", (): void => {
  for (const ratio of [0, 0.5, 1])
    assert.equal(restitutionMaterialArchetype("rubber", ratio, "sample"), ratio);
});

test("refuses a ratio just outside either end", (): void => {
  for (const ratio of [-Number.MIN_VALUE, 1 + Number.EPSILON])
    assert.throws(() => restitutionMaterialArchetype("rubber", ratio, "sample"), {
      name: "AutoMovieArchetypeRefusal",
      axis: "restitution",
      value: ratio,
      feasible: { kind: "range", minimum: 0, maximum: 1, unit: "" },
    });
});

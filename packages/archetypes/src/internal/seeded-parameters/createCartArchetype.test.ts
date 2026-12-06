import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieArchetypeCart } from "../../vehicles/AutoMovieArchetypeCart";
import { createCartArchetype } from "./createCartArchetype";

test("refuses a model another kind of cart makes, listing the kind's own", (): void => {
  for (const [kind, model, values] of [
    ["cart", "brewster", ["multiUse", "dennettGig"]],
    ["rickshaw", "carter120", ["edo89210382", "edo90360001", "powerhouse245268"]],
    ["chariot", "peters", ["carter120", "carter121", "carter122", "carter161", "carter332", "carter333"]],
    ["carriage", "dennettGig", ["brewster", "minerStevens", "peters"]],
  ] satisfies [AutoMovieArchetypeCart.Kind, AutoMovieArchetypeCart.Model, string[]][])
    assert.throws(() => createCartArchetype({ kind, model }, 1), {
      name: "AutoMovieArchetypeRefusal",
      archetype: "cart",
      axis: "model",
      value: model,
      feasible: { kind: "alternatives", values },
    });
});

test("builds each modelled kind from its own model", (): void => {
  for (const [kind, model] of [
    ["cart", "dennettGig"],
    ["rickshaw", "edo90360001"],
    ["chariot", "carter161"],
    ["carriage", "minerStevens"],
  ] satisfies [AutoMovieArchetypeCart.Kind, AutoMovieArchetypeCart.Model][])
    assert.doesNotThrow(() => createCartArchetype({ kind, model }, 1), kind);
});

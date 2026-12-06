import { assert, test } from "../../../../../test/src/support/unit";
import { createCareItemArchetype } from "./createCareItemArchetype";

test("refuses a model another kind of care item makes, listing the kind's own", (): void => {
  assert.throws(() => createCareItemArchetype({ kind: "razor", model: "alltub19" }, 1), {
    name: "AutoMovieArchetypeRefusal",
    archetype: "careItem",
    axis: "model",
    value: "alltub19",
    feasible: { kind: "alternatives", values: ["edwinJagger", "gilletteMach3"] },
  });
  assert.throws(() => createCareItemArchetype({ kind: "tube", model: "gilletteMach3" }, 1), {
    axis: "model",
    value: "gilletteMach3",
  });
});

test("builds a modelless kind whatever model the saved input names", (): void => {
  for (const kind of ["tissue", "comb", "toothbrush", "lipstick"] as const)
    assert.doesNotThrow(() => createCareItemArchetype({ kind, model: "gilletteMach3" }, 1), kind);
  assert.doesNotThrow(() => createCareItemArchetype({ kind: "tube", model: "alltub50" }, 1));
});

import { assert, test } from "../../../../../test/src/support/unit";
import { createVesselArchetype } from "./createVesselArchetype";

test("refuses a model another kind of vessel makes, listing the kind's own", (): void => {
  for (const [kind, model, values] of [
    ["bowl", "harris", ["ikea365", "sunnyDay18", "sunnyDayCereal"]],
    ["ashtray", "ikea365", ["nachtmann", "harris"]],
  ] as const)
    assert.throws(() => createVesselArchetype({ kind, model }, 1), {
      name: "AutoMovieArchetypeRefusal",
      archetype: "vessel",
      axis: "model",
      value: model,
      feasible: { kind: "alternatives", values },
    });
});

test("builds a pot or vase whatever model the saved input names, and a pot of its own kind", (): void => {
  for (const kind of ["saucepan", "stockpot", "vase"] as const)
    assert.doesNotThrow(() => createVesselArchetype({ kind, model: "harris" }, 1), kind);
  assert.notDeepEqual(
    createVesselArchetype({ kind: "saucepan" }, 1).dimensions,
    createVesselArchetype({ kind: "stockpot" }, 1).dimensions,
  );
});

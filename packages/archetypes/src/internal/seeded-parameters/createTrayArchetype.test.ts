import { assert, test } from "../../../../../test/src/support/unit";
import { createTrayArchetype } from "./createTrayArchetype";

test("refuses a model the other kind makes, listing the kind's own", (): void => {
  for (const [kind, model, values] of [
    ["tray", "risatorp25", ["smorling", "grilltider", "smula"]],
    ["basket", "smula", ["risatorp25", "risatorp42"]],
  ] as const)
    assert.throws(() => createTrayArchetype({ kind, model }, 1), {
      name: "AutoMovieArchetypeRefusal",
      archetype: "tray",
      axis: "model",
      value: model,
      feasible: { kind: "alternatives", values },
    });
});

test("builds each kind from its own model", (): void => {
  assert.doesNotThrow(() => createTrayArchetype({ kind: "tray", model: "grilltider" }, 1));
  assert.doesNotThrow(() => createTrayArchetype({ kind: "basket", model: "risatorp42" }, 1));
});

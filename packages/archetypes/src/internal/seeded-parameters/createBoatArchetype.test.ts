import { assert, test } from "../../../../../test/src/support/unit";
import { createBoatArchetype } from "./createBoatArchetype";

test("refuses a model another kind of boat makes, listing the kind's own", (): void => {
  for (const [kind, model, values] of [
    ["rowboat", "prospector16", ["thamesSkiff", "whitehallSkiff", "whitehall17"]],
    ["canoe", "whitehall17", ["prospector16", "discovery169", "spiritII", "minnesotaII"]],
  ] as const)
    assert.throws(() => createBoatArchetype({ kind, model }, 1), {
      name: "AutoMovieArchetypeRefusal",
      archetype: "boat",
      axis: "model",
      value: model,
      feasible: { kind: "alternatives", values },
    });
});

test("builds each kind from its own model, and a launch whatever model the saved input names", (): void => {
  assert.doesNotThrow(() => createBoatArchetype({ kind: "rowboat", model: "whitehall17" }, 1));
  assert.doesNotThrow(() => createBoatArchetype({ kind: "canoe", model: "spiritII" }, 1));
  assert.doesNotThrow(() => createBoatArchetype({ kind: "launch", model: "thamesSkiff" }, 1));
});

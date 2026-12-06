import { assert, test } from "../../../../../test/src/support/unit";
import { createKeyboardArchetype } from "./createKeyboardArchetype";

test("refuses a model the other kind makes, listing the kind's own", (): void => {
  for (const [kind, model, values] of [
    ["keyboard", "air13", ["numericKeypad", "touchId"]],
    ["laptop", "touchId", ["air13", "air15"]],
  ] as const)
    assert.throws(() => createKeyboardArchetype({ kind, model }, 1), {
      name: "AutoMovieArchetypeRefusal",
      archetype: "keyboard",
      axis: "model",
      value: model,
      feasible: { kind: "alternatives", values },
    });
});

test("builds each kind from its own model", (): void => {
  assert.doesNotThrow(() => createKeyboardArchetype({ kind: "keyboard", model: "touchId" }, 1));
  assert.doesNotThrow(() => createKeyboardArchetype({ kind: "laptop", model: "air15" }, 1));
});

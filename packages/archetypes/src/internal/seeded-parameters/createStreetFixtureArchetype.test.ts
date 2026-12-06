import { assert, test } from "../../../../../test/src/support/unit";
import { createStreetFixtureArchetype } from "./createStreetFixtureArchetype";

test("refuses a model another street fixture makes, listing the kind's own", (): void => {
  for (const [kind, model, values] of [
    ["trafficCone", "STOP 30 in", ["cone 18 in", "cone 28 in"]],
    ["bollard", "cone 28 in", ["R-1007-04", "R-1007-06", "R-1007-08", "R-1007-10"]],
    ["signPost", "R-1007-04", ["STOP 30 in", "STOP 36 in"]],
  ] as const)
    assert.throws(() => createStreetFixtureArchetype({ kind, model }, 1), {
      name: "AutoMovieArchetypeRefusal",
      archetype: "streetFixture",
      axis: "model",
      value: model,
      feasible: { kind: "alternatives", values },
    });
});

test("builds a hydrant or lamp post whatever model the saved input names", (): void => {
  for (const kind of ["hydrant", "lampPost"] as const)
    assert.doesNotThrow(() => createStreetFixtureArchetype({ kind, model: "STOP 36 in" }, 1), kind);
  assert.doesNotThrow(() => createStreetFixtureArchetype({ kind: "bollard", model: "R-1007-10" }, 1));
});

import type { AutoMovieArchetypeBoat } from "../../vehicles/AutoMovieArchetypeBoat";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createBoatArchetype } from "./createBoatArchetype";

test("refuses a model another kind of boat makes, listing the kind's own hulls in catalogue order", (): void => {
  const cases: [AutoMovieArchetypeBoat.Kind, AutoMovieArchetypeBoat.Model, string[]][] = [
    ["rowboat", "prospector16", ["thamesSkiff", "whitehallSkiff", "whitehall17"]],
    ["canoe", "whitehall17", ["prospector16", "discovery169", "spiritII", "minnesotaII"]],
  ];
  for (const [kind, model, values] of cases)
    assert.throws(() => createBoatArchetype({ kind, model }, 1), {
      name: "AutoMovieArchetypeRefusal",
      archetype: "boat",
      axis: "model",
      value: model,
      feasible: { kind: "alternatives", values },
    });
});

test("builds each kind from its own named hull, and a launch from its bands whatever model the saved input names", (): void => {
  assert.equal(createBoatArchetype({ kind: "rowboat", model: "whitehall17" }, 1).provenance.models["model"], "whitehall17");
  assert.equal(createBoatArchetype({ kind: "canoe", model: "spiritII" }, 1).provenance.models["model"], "spiritII");
  assert.equal(createBoatArchetype({ kind: "launch", model: "thamesSkiff" }, 1).provenance.models["model"], undefined);
});

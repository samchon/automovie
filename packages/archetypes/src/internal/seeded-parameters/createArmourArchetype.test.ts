import { assert, test } from "../../../../../test/src/support/unit";
import { createArmourArchetype } from "./createArmourArchetype";

const HELMETS = ["met26453", "met25388", "met23232", "met26508", "met26512", "met21972"] as const;

test("refuses a model another piece of armour makes, listing the piece's own", (): void => {
  for (const [kind, model, values] of [
    ["openHelmet", "met22359", HELMETS],
    ["closedHelmet", "met34324", HELMETS],
    ["brimmedHelmet", "met23255", HELMETS],
    ["cuirass", "met26453", ["met22359", "met23084"]],
    ["mail", "met23084", ["met34324", "met22415", "met633538", "met27635"]],
    ["gauntlet", "met24896", ["met23255", "met23256", "met23199"]],
    ["vambrace", "met23199", ["met24896", "met35850"]],
  ] as const)
    assert.throws(() => createArmourArchetype({ kind, model }, 1), {
      name: "AutoMovieArchetypeRefusal",
      archetype: "armour",
      axis: "model",
      value: model,
      feasible: { kind: "alternatives", values },
    });
});

test("builds every helmet kind from the one helmet list, each by its own kind", (): void => {
  const open = createArmourArchetype({ kind: "openHelmet", model: "met25388" }, 1);
  const closed = createArmourArchetype({ kind: "closedHelmet", model: "met25388" }, 1);
  assert.notDeepEqual(open.parts.map(({ id }) => id), closed.parts.map(({ id }) => id));
});

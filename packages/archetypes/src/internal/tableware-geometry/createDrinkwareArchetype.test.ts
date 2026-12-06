import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createDrinkwareArchetype } from "./createDrinkwareArchetype";

test("fills a vessel from empty to full and refuses a fill outside that on its axis", (): void => {
  for (const fill of [0, 0.5, 1]) assert.doesNotThrow(() => createDrinkwareArchetype({ kind: "cup", fill }));
  for (const fill of [-0.5, 1.5])
    assert.throws(() => createDrinkwareArchetype({ kind: "cup", fill }), { name: "AutoMovieArchetypeRefusal", axis: "fill" });
});

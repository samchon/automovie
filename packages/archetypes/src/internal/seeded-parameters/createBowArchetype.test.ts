import { assertArchetypeSurfaces } from "../../../../../test/src/support/archetypes/assertArchetypeSurfaces";
import { test } from "../../../../../test/src/support/unit";
import { createBowArchetype } from "./createBowArchetype";

test("makes a longbow's limbs and grip of wood and leaves its string unstated", (): void => {
  // Wood on concrete rests at 0.61 to 0.88; no source gives a kinetic value.
  assertArchetypeSurfaces(
    createBowArchetype({ kind: "longbow" }, 1),
    { lowerLimb: "wood", upperLimb: "wood", grip: "wood", string: null },
    [(0.61 + 0.88) / 2, undefined],
  );
});

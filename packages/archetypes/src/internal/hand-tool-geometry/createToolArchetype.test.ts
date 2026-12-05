import { assertArchetypeSurfaces } from "../../../../../test/src/support/archetypes/assertArchetypeSurfaces";
import { test } from "../../../../../test/src/support/unit";
import { createToolArchetype } from "./createToolArchetype";

test("makes cutlery of steel resting at steel's pair on concrete", (): void => {
  // Steel on concrete: 0.52 static, 0.46 kinetic.
  const steel = [0.52, 0.46] as const;
  assertArchetypeSurfaces(createToolArchetype({ kind: "spoon" }, 1), { handle: "steel", bowl: "steel" }, steel);
  assertArchetypeSurfaces(createToolArchetype({ kind: "fork" }, 1), { handle: "steel", tines: "steel" }, steel);
  assertArchetypeSurfaces(createToolArchetype({ kind: "ladle" }, 1), { handle: "steel", bowl: "steel" }, steel);
});

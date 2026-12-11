import assert from "node:assert/strict";

import { AutoMovieArchetypeArmour } from "../../../weapons/AutoMovieArchetypeArmour";

/** Build an admitted armour fixture for a downstream geometry assertion. */
export function requireTestArmour(
  params: AutoMovieArchetypeArmour.IParams,
): AutoMovieArchetypeArmour.IAssemblyModel {
  const result: ReturnType<typeof AutoMovieArchetypeArmour.create> =
    AutoMovieArchetypeArmour.create(params);
  if (!result.success) assert.fail(JSON.stringify(result.errors));
  return result.value;
}

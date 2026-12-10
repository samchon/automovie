import type { AutoMovieArchetypeArmour } from "../../weapons/AutoMovieArchetypeArmour";
import type { buildCostumeConstruction } from "./buildCostumeConstruction";

/** Use a fitted model in the concrete costume producers. */
export function requireCostumeConstruction(
  result: ReturnType<typeof buildCostumeConstruction>,
): AutoMovieArchetypeArmour.IAssemblyModel {
  if (!result.success) throw result.errors[0]!;
  return result.data;
}

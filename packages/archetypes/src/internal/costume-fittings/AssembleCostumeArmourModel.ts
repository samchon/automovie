import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeArmour } from "../../weapons/AutoMovieArchetypeArmour";

/**
 * The shared measured costume model, retaining its wear socket.
 */
export type AssembleCostumeArmourModel = AutoMovieArchetype<
  AutoMovieArchetypeArmour.Affordance,
  AutoMovieArchetypeArmour.Dimension
>;

import { AutoMovieArchetypeBuilder } from "../../../core/AutoMovieArchetypeBuilder";
import type { AutoMovieArchetypeStageWeaponProp } from "../../../props/AutoMovieArchetypeStageWeaponProp";

/*
 * The base dimensions offered to the owning silhouette builder.
 */
/**
 * Builder for named digital stage silhouette contacts.
 */
export type Builder = AutoMovieArchetypeBuilder<
  AutoMovieArchetypeStageWeaponProp.Affordance,
  AutoMovieArchetypeStageWeaponProp.Dimension
>;

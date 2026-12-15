import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import type { AutoMovieArchetypeStageWeaponProp } from "../../props/equipment/AutoMovieArchetypeStageWeaponProp";

/*
 * The base dimensions offered to the owning silhouette builder.
 */
/**
 * Builder for named digital stage silhouette contacts.
 */
export type StageShaftConstructionBuilder = AutoMovieArchetypeBuilder<
  AutoMovieArchetypeStageWeaponProp.Affordance,
  AutoMovieArchetypeStageWeaponProp.Dimension
>;

import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import type { AutoMovieArchetypeProjectile } from "../../weapons/AutoMovieArchetypeProjectile";

/*
 * Resolved digital prop dimensions and optional named reference model.
 */
/**
 * Builds one digital silhouette and its existing metadata.
 */
export type StageTokenConstructionBuild = (
  builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeProjectile.Affordance,
    AutoMovieArchetypeProjectile.Dimension
  >,
  d: Readonly<
    Partial<Record<AutoMovieArchetypeProjectile.Dimension, number>>
  >,
  model: AutoMovieArchetypeProjectile.Model | undefined,
) => AutoMovieArchetype<
  AutoMovieArchetypeProjectile.Affordance,
  AutoMovieArchetypeProjectile.Dimension
>;

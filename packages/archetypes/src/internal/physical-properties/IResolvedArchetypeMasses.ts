import type { AutoMovieArchetypeMass } from "../../core/AutoMovieArchetypeMass";

/**
 * Combined rigid-body mass properties and per-part mass shares derived from
 * one shared pass over an archetype's parts.
 */
export interface IResolvedArchetypeMasses {
  /** Whole-model mass, centre of mass and inertia tensor. */
  readonly properties: AutoMovieArchetypeMass.IProperties;

  /** Per-part mass distribution summing to `properties.mass`. */
  readonly masses: Record<string, number>;
}

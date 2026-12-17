import type {
  IAutoMovieCompiledModel,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieArchetype } from "./AutoMovieArchetype";

/**
 * How an archetype breaks: the sets of its parts a hit breaks off as fragments,
 * and what is left.
 *
 * A producer declares its fragment sets, each a group of its own parts that
 * leaves as one fragment, and a calibrated `contact.fracture` energy. At or
 * above it, each set becomes an archetype of its own. No piece breaks again.
 */
export namespace AutoMovieArchetypeFracture {
  /** One fragment set: the parts that break off together. */
  export type ISet = IAutoMovieCompiledModel.IFragment;

  /** A hit on an archetype. */
  export interface IHit {
    /**
     * The hit's finite nonnegative energy, joules.
     *
     * @minimum 0
     */
    energy: number;

    /**
     * The hit's finite-component momentum, kilogram metres per second, in the
     * archetype's space.
     */
    momentum: IAutoMovieVector3;
  }

  /**
   * What a hit leaves of an archetype, as archetypes: what
   * `AutoMovieArchetype.broken` returns.
   */
  export interface IPieces<Id extends string, Dimension extends string> {
    /** What stays; null when every part broke off. */
    remainder: AutoMovieArchetype<Id, Dimension> | null;

    /** Each fragment as an archetype, with its velocity. */
    fragments: IPiece<Dimension, Id>[];
  }

  /** One fragment as an archetype, and the velocity it leaves with. */
  export interface IPiece<Dimension extends string, Id extends string = never> {
    /** The set's id. */
    id: string;

    /** The fragment with the contacts of its parts, at rest. */
    archetype: AutoMovieArchetype<Id, Dimension>;

    /** The velocity it leaves with, metres per second, in the archetype's space. */
    velocity: IAutoMovieVector3;
  }
}

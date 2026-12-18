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

  /** A hit on an archetype, in the archetype's space. */
  export type IHit = IAutoMovieCompiledModel.IHit;

  /**
   * What a hit leaves of an archetype, as archetypes, and the motion they all
   * leave with: what `AutoMovieArchetype.broken` returns.
   */
  export interface IPieces<Id extends string, Dimension extends string> {
    /** What stays; null when every part broke off. */
    remainder: AutoMovieArchetype<Id, Dimension> | null;

    /** Each fragment as an archetype. */
    fragments: IPiece<Dimension, Id>[];

    /**
     * Velocity of every piece's own centre of mass, the remainder's too, metres
     * per second, in the archetype's space.
     */
    velocity: IAutoMovieVector3;

    /**
     * Angular velocity of every piece, the remainder too, radians per second, in
     * the archetype's space.
     */
    angularVelocity: IAutoMovieVector3;
  }

  /** One fragment as an archetype. */
  export interface IPiece<Dimension extends string, Id extends string = never> {
    /** The set's id. */
    id: string;

    /** The fragment with the contacts of its parts, at rest. */
    archetype: AutoMovieArchetype<Id, Dimension>;
  }
}

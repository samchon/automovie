import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/domestic/AutoMovieArchetypeQuadrupedBody";

/** A forelimb's bones and prepared landing positions. */
export interface IEquineSpanishWalkLimb {
  /** The limb's bones, root first. */
  bones: readonly AutoMovieArchetypeQuadrupedBody.Bone[];

  /** Each landing's world forward coordinate, metres, in time order. */
  landings: readonly number[];

  /** The place of the first landing after a film second. */
  after: (t: number) => number;
}

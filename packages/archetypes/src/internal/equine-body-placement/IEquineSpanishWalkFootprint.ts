import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/domestic/AutoMovieArchetypeQuadrupedBody";

/** The landing slot for one forefoot at a shared time. */
export interface IEquineSpanishWalkFootprint {
  /** The terminal bar. */
  hoof: AutoMovieArchetypeQuadrupedBody.Bone;

  /** The limb's landings, filled at `index`. */
  landings: number[];

  /** The landing's place. */
  index: number;
}

import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/domestic/AutoMovieArchetypeQuadrupedBody";

/** Free coordinates of a four-limb solution at a support change or swing apex. */
export interface IQuadrupedSupportKey {
  /** Whole-body displacement from the trajectory, metres. */
  readonly height: number;
  readonly shift: number;
  /** Parent rotation and absolute cannon angle in radians, swing correction in metres. */
  readonly limbs: Readonly<Record<AutoMovieArchetypeQuadrupedBody.Limb, {
    readonly turn: number;
    readonly cannon: number;
    readonly offset: number;
  }>>;
}

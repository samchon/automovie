/** A collar round a four-legged animal's neck and the straight lead from it. */
export namespace AutoMovieArchetypeQuadrupedLead {
  /** Sizes of the collar and the lead, metres. */
  export interface IParams {
    /**
     * The collar's width along the neck.
     *
     * @exclusiveMinimum 0
     */
    width: number;

    /**
     * The collar's thickness outward from the neck.
     *
     * @exclusiveMinimum 0
     */
    thickness: number;

    /**
     * The whole lead's length from the collar.
     *
     * @exclusiveMinimum 0
     */
    leadLength: number;

    /**
     * Radius of the round lead.
     *
     * @exclusiveMinimum 0
     */
    leadRadius: number;
  }
}

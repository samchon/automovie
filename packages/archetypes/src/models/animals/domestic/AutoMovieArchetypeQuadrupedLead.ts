import type { IAutoMovieModelLine } from "@automovie/interface";

/** A collar round a four-legged animal's neck and the lead from it. */
export namespace AutoMovieArchetypeQuadrupedLead {
  /** What was measured of a lead or a rein that hangs. */
  export interface ICord {
    /** How its whole cross section stretches, bends and twists. */
    matter: IAutoMovieModelLine.IMatter;

    /**
     * Its mass, kilograms per metre.
     *
     * @exclusiveMinimum 0
     */
    linearMass: number;
  }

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

    /**
     * The measured lead. With it the lead is a limp cord that is fast to the collar
     * and falls until a hand takes it. Absent, it is stiff and stays straight.
     */
    leadCord?: ICord;

    /**
     * Height above the floor of the hand that holds the middle of the lead. Absent,
     * the lead runs level.
     */
    handHeight?: number;
  }
}

import type { AutoMovieVector3Tuple } from "@automovie/interface";

/** The joint centres of the left leg and the heights that place them. */
export namespace IHumanLegBones {
  /** The three joint centres of the left leg. */
  export interface IBones {
    /** Hip joint centre. */
    hip: AutoMovieVector3Tuple;

    /** Knee joint centre. */
    knee: AutoMovieVector3Tuple;

    /** Ankle joint centre, at the lateral malleolus. */
    ankle: AutoMovieVector3Tuple;
  }

  /** What the bones are placed from. */
  export interface IInput {
    /** Hip centre height in mm, above the knee. */
    hipHeight: number;

    /** Knee centre height in mm, above the ankle. */
    kneeHeight: number;

    /** Lateral malleolus height, mm: the foot's `ankleHeight` input. */
    ankleHeight: number;

    /** The hip's centre forward of the ankles' midpoint, mm. */
    hipForward: number;

    /** Lean of the line from the hip to the ankle outward from the plumb, degrees. */
    hipAbduction: number;
  }
}

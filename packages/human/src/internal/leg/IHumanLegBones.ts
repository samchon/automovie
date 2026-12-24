import type { AutoMovieVector3Tuple } from "@automovie/interface";

/**
 * Canonical-left leg joint centres, segment lengths and stature/ankle placement
 * inputs. Runtime construction and admission remain with AutoMovieHumanLegBones
 * in Human.
 */
export namespace IHumanLegBones {
  /** The three joint centres of the left leg and the bones' lengths. */
  export interface IBones {
    /** Hip joint centre. */
    hip: AutoMovieVector3Tuple;

    /** Knee joint centre. */
    knee: AutoMovieVector3Tuple;

    /** Ankle joint centre, at the lateral malleolus. */
    ankle: AutoMovieVector3Tuple;

    /** Femur, hip to knee, mm. */
    femur: number;

    /** Tibia, knee to ankle, mm. */
    tibia: number;
  }

  /** What the bones are placed from. */
  export interface IInput {
    /**
     * Observed hip centre height in mm, above the knee.
     *
     * @exclusiveMinimum 0
     */
    hipHeight?: number;

    /**
     * Observed knee centre height in mm, above the ankle.
     *
     * @exclusiveMinimum 0
     */
    kneeHeight?: number;

    /** Stature, mm. */
    stature: number;

    /** Lateral malleolus height, mm: the foot's `ankleHeight` input. */
    ankleHeight: number;

    /** The hip's centre forward of the ankles' midpoint, mm. */
    hipForward: number;

    /** Lean of the line from the hip to the ankle outward from the plumb, degrees. */
    hipAbduction: number;
  }
}

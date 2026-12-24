import type { AutoMovieHumanSide } from "@automovie/interface";

/** A weight the performer already holds as the set begins. */
export type IExerciseLoad =
  | IExerciseLoad.IOneHand
  | IExerciseLoad.IEachHand
  | IExerciseLoad.IBothHands;

/** The ways a weight is held. */
export namespace IExerciseLoad {
  /** One weight in one hand, such as a kettlebell. */
  export interface IOneHand {
    /** The weight's subject. */
    prop: string;

    /** The hand that holds it. */
    hand: AutoMovieHumanSide;
  }

  /** One weight in each hand, such as a pair of dumbbells. */
  export interface IEachHand {
    /** The subject each hand holds. */
    props: Readonly<Record<AutoMovieHumanSide, string>>;
  }

  /** One weight in both hands, such as a barbell. */
  export interface IBothHands {
    /** The weight's subject. */
    prop: string;

    /** The site of the weight that each hand holds. */
    grips: Readonly<Record<AutoMovieHumanSide, string>>;

    /** The hand that guides it; `left` when absent. */
    lead?: AutoMovieHumanSide;

    /**
     * Metres from the floor to the grips while the weight stands on the floor, read by the
     * lifts that start there. 0.225 when absent: half of the 450 mm disc of the
     * International Weightlifting Federation's rules.
     *
     * @exclusiveMinimum 0
     */
    rests?: number;
  }
}

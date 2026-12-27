import type { AutoMovieHumanSex } from "@automovie/interface";

/** Heights of the hip and the knee, and the landmarks they are told by. */
export namespace IHumanLegHeights {
  /** Heights of the joint centres above the floor, mm. */
  export interface IOutput {
    /** Hip joint centre. */
    hip: number;

    /** Knee joint centre. */
    knee: number;
  }

  /** Heights of the landmarks of one leg above the floor, mm. */
  export interface ILandmarks {
    /** Crotch height, mm. */
    crotch: number;

    /** Height of the middle of the kneecap, mm. */
    midpatella: number;
  }

  /** One person's size and the landmarks of both legs. */
  export interface IInput {
    /** The sex whose survey gives the averages. */
    sex: AutoMovieHumanSex;

    /** Stature, mm. */
    stature: number;

    /** Mass, kg. */
    mass: number;

    /** The landmarks of each leg. */
    legs: Readonly<Record<"left" | "right", ILandmarks>>;
  }
}

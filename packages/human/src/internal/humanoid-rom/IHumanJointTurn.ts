import type { AutoMovieClinicalAxis } from "@automovie/interface";

/** An angle of a joint that comes with another angle of the same joint. */
export interface IHumanJointTurn {
  /** The joint. */
  bone: string;

  /** Which of its angles comes along. */
  axis: AutoMovieClinicalAxis;

  /** The angle that leads. */
  by: AutoMovieClinicalAxis;

  /** Angles that come with the leading one, linear between two rows and level beyond both ends. */
  rows: IHumanJointTurn.IRow[];
}
export namespace IHumanJointTurn {
  /** One pair of angles, degrees. */
  export interface IRow {
    /** The leading angle. It rises from row to row. */
    at: number;

    /** The angle that comes with it. */
    turn: number;
  }
}

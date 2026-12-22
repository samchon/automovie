import type { AutoMovieVector3Tuple, IAutoMovieHumanBodyMeasures } from "@automovie/interface";

/** A sketch whose size decides how large the skin round it is drawn for one person. */
export type IHumanGirth = IHumanGirth.ITape | IHumanGirth.IFollow;

export namespace IHumanGirth {
  interface ISketch {
    /** Part whose sketch it is. */
    readonly part: string;
    /** Number of the sketch in the part. */
    readonly sketch: number;
  }

  /** A sketch that takes the girth of a body measure. */
  export interface ITape extends ISketch {
    readonly type: "tape";
    readonly measure: Length;
    /** Tape round the drawn body at the level of the measure, in millimetres. */
    readonly girth: number;
    /** Breadth and depth of the same level. They count where the person's own are given. */
    readonly sides?: readonly [breadth: Length, depth: Length];
    readonly still?: IStill;
  }

  /** Unit way to the side where the skin keeps its drawn place: down to the floor, or towards the other leg. */
  type IStill = AutoMovieVector3Tuple;

  /** A sketch that is stretched like that of an earlier tape: a finger like its hand. */
  export interface IFollow extends ISketch {
    readonly type: "follow";
    /** Number of the tape in the list. */
    readonly tape: number;
    readonly still?: IStill;
  }

  /** A body measure in millimetres. */
  export type Length = {
    [Key in keyof IAutoMovieHumanBodyMeasures]: IAutoMovieHumanBodyMeasures[Key] extends number ? Key : never;
  }[keyof IAutoMovieHumanBodyMeasures];
}

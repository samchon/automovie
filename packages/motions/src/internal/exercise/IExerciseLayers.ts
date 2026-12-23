import type { IAutoMovieMotionHumanOperand } from "@automovie/interface";

/** Operations laid over the body of a set, each group with the parts that place it. */
export interface IExerciseLayers {
  /** To add to the law's parts, in order. */
  readonly parts: readonly IExerciseLayers.IPart[];

  /** To add to the binding's groups, each under the name of its part. */
  readonly groups: Readonly<Record<string, readonly IAutoMovieMotionHumanOperand<string>[]>>;
}

/** Companion types of {@link IExerciseLayers}. */
export namespace IExerciseLayers {
  /** The place of one group in the order of the parts. */
  export interface IPart {
    readonly type: "inputs";

    /** The group's name. */
    readonly name: string;

    /** The name later parts lie over it by; none when absent. */
    readonly as?: string;

    /** The earlier parts it lies over. */
    readonly over?: readonly string[];

    /** Each operation of the group also lies over the ones before it. */
    readonly chained?: boolean;
  }
}

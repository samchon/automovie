import type { AutoMovieCompilerSide } from "@automovie/interface";

import type { AutoMovieKinematicsPoseSolve } from "../../services/AutoMovieKinematicsPoseSolve";

/** The pose guesses read and written by one part of a play. */
export interface IPoseHistory {
  begin(previous?: readonly IPoseHistory.IChange[]): void;
  end(): readonly IPoseHistory.IChange[];

  /** Preserve the actual time and side before a constant pose simplifies its clock. */
  component?<Value>(second: number, side: AutoMovieCompilerSide, run: () => Value): Value;

  /** Speculative work must neither consult nor replace a former accepted pose. */
  trial?<Value>(run: () => Value): Value;

  /** Apply every change in order, or none if this play began the part differently. */
  restore(changes: readonly IPoseHistory.IChange[]): boolean;
}

export namespace IPoseHistory {
  /** The first read and the last write of a question. Absence counts at both ends. */
  export interface IChange {
    readonly unit: string;
    readonly before: IAnswer | undefined;
    readonly after: IAnswer | undefined;
    readonly components?: readonly (IComponent | null)[];
  }

  /** A completed, silent solve within a question split into independent parts. */
  export interface IComponent {
    readonly second: number;
    readonly side: AutoMovieCompilerSide;
    readonly asked: Omit<AutoMovieKinematicsPoseSolve.IProps, "boundReach">;
    readonly answer: AutoMovieKinematicsPoseSolve.ISolved;
  }

  /** The data that decide where a later solve begins. */
  export interface IAnswer {
    readonly asked: Pick<AutoMovieKinematicsPoseSolve.IProps,
      "near" | "guess" | "masses" | "kept" | "bases" | "reach" | "rates" | "moved">;
    readonly statements: readonly string[];
    readonly part: Pick<AutoMovieKinematicsPoseSolve.IProps["part"], "unknowns" | "statements">;
    readonly former: AutoMovieKinematicsPoseSolve.ISolved["pose"] | undefined;
    readonly pose: AutoMovieKinematicsPoseSolve.ISolved["pose"];
  }
}

import type { AutoMovieKinematicsPoseSolve } from "../../services/AutoMovieKinematicsPoseSolve";

/** The pose guesses read and written by one part of a play. */
export interface IPoseHistory {
  begin(): void;
  end(): readonly IPoseHistory.IChange[];

  /** Apply every change in order, or none if this play began the part differently. */
  restore(changes: readonly IPoseHistory.IChange[]): boolean;
}

export namespace IPoseHistory {
  /** The first read and the last write of a question. Absence counts at both ends. */
  export interface IChange {
    readonly unit: string;
    readonly before: IAnswer | undefined;
    readonly after: IAnswer | undefined;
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

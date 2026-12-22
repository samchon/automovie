import type { AutoMovieGeometryBodySolveOperations as Solve } from "@automovie/geometry";

/**
 * Rows that judge one instant together and take one penalty together. They read
 * the pose that the instant was moved to last.
 */
export interface IBodySource {
  /** What the columns of the slopes read, block after block. */
  readonly columns: readonly IBodySource.IColumn[];
  /** The rows of the next solve. Those of the last one keep their places. */
  open(): IBodySource.IRows;
  /** The limit that a row belongs to. */
  name(row: number): string;
  /** What one unit of a row is. */
  unit(row: number): IBodySource.IUnit;
  /** Fill the values of the rows opened last. */
  read(): void;
  /** Fill the slopes at the pose of the values. */
  slope(): void;
  /** Add the second derivative of the rows under their forces, a square matrix over the columns. */
  bend?(forces: Float64Array, matrix: Float64Array): void;
}

/** Companion types of {@link IBodySource}. */
export namespace IBodySource {
  export type IRows = Pick<Solve.IConstrainedGroup, "kinds" | "values" | "slopes">;
  /** The change of an actor, its rate, or what the holds of all leave free. */
  export type IColumn =
    | { readonly type: "change" | "rate"; readonly actor: number }
    | { readonly type: "free" };
  export interface IUnit {
    readonly amount: number;
    readonly unit: "m" | "deg";
  }
}

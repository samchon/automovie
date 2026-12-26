import type { IAutoMovieModelShapeTube } from "@automovie/interface";

/** The wall of a part that goes round its own Y, straight from one row to the next. */
export interface IRoundWall {
  /** From the lowest up. */
  readonly outer: readonly IRoundWall.IRow[];

  /** The bore, from the lowest up, with radii of zero where the part is solid. */
  readonly inner: readonly IRoundWall.IRow[];

  /** Heights of the foot and of the rim. */
  readonly ends: readonly [foot: number, rim: number];

  /** Where the wall is thinnest. */
  readonly thickness: number;

  /** Part of the circle that it covers; the whole circle when absent. */
  readonly arc?: IAutoMovieModelShapeTube.IArc;
}

export namespace IRoundWall {
  export type Radii = Readonly<Record<"x" | "z", number>>;

  export interface IRow extends Radii {
    readonly y: number;
  }
}

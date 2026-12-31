import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDrawing,
  IAutoMovieModelDrawingFinish,
} from "@automovie/interface";

/** Names that the drawing helpers share. Profiles are shares of the replaced cell's sizes. */
export namespace IDetailForm {
  export type Length<D extends string> = IAutoMovieModelDeclaration.IBind<number, D>;
  export type Form<D extends string> = IAutoMovieModelDeclaration.INode<
    IAutoMovieModelDrawing,
    D
  >["form"];
  export type Body<D extends string> = IAutoMovieModelDeclaration.IBind<
    IAutoMovieModelDrawing.IBody,
    D
  >;

  /** Local axis along which a form runs. The section's axes are the next two in cyclic order. */
  export type Axis = IAutoMovieModelDrawingFinish.Axis;

  /** A finish for a part of any size, which the compiler lays out in the part's own cell. */
  export type Dress = IAutoMovieModelDeclaration.IBind<IAutoMovieModelDrawingFinish, never>;

  /**
   * The first row whose name matches a part draws it. A part of a shape that does not fill its
   * cell, such as a loft, takes a dress of its own wall alone, unless the row fits it to any shape.
   */
  export type Row = readonly [part: RegExp, dress: Dress, shapes?: "any"];

  /**
   * Shares of the radius and of the height above the lower end, from bottom to top, and a
   * further rise in shares of the radius.
   */
  export type Meridian<Height = number> = readonly (readonly [radius: number, height: Height, rise?: number])[];

  /** Shares of the half sizes, counterclockwise about the axis. */
  export type Outline = readonly (readonly [u: number, v: number])[];

  /** A cut section supplied as authored corners or a rectangle with a rounded edge. */
  export type Cut = IAutoMovieModelDrawingFinish.IRectangle
    | readonly (readonly [Length<never>, Length<never>])[];

  /** One section of a carved form, in shares of the half sizes across its axis. */
  export type Station = readonly [
    /** Share of the length from the lower end. */
    at: number,
    u: number,
    v: number,
    /** Two is an ellipse, and a greater one comes nearer to a rectangle. Two where absent. */
    power?: number,
    /** The section's middle. Zero where absent. */
    du?: number,
    dv?: number,
  ];

  /** A length along one axis: a share of the cell's size there, and one of its size along X. */
  export type Measure = Length<never> | readonly [own: Length<never>, x: Length<never>];

  /** A cell within the cell. */
  export interface IPiece {
    readonly dress: Dress;
    readonly size: readonly [x: Measure, y: Measure, z: Measure];
    /** Its middle from the cell's middle. The cell's middle where absent. */
    readonly at?: readonly [x: Measure, y: Measure, z: Measure];
    /** Degrees about X, then the turned Y, then the turned Z, about its own middle. */
    readonly turn?: Readonly<Partial<Record<Axis, number>>>;
    /** How many of it stand round local Y, the first one a share of the pitch beyond its place. */
    readonly round?: readonly [count: number, phase?: number];
  }
}

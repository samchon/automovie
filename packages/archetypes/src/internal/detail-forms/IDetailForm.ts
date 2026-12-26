import type { IAutoMovieModelDeclaration, IAutoMovieModelDrawing } from "@automovie/interface";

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
  export type Axis = "x" | "y" | "z";

  /** The cell a form takes the place of. */
  export interface ICell<D extends string> {
    /** Full sizes along the local axes, metres. */
    readonly size: Readonly<Record<Axis, Length<D>>>;

    /** Local height of its middle, for a cell that does not lie about its origin. */
    readonly middle?: Length<D>;

    /** Radius of its bore at the lower end. */
    readonly bore?: Length<D>;
  }

  /** A form for a cell of any size. */
  export type Dress = <D extends string>(cell: ICell<D>) => Form<D>;

  /** The first row whose name matches a part draws it. */
  export type Row = readonly [part: RegExp, dress: Dress];

  /**
   * Shares of the radius and of the height above the lower end, from bottom to top, and a
   * further rise in shares of the radius.
   */
  export type Meridian = readonly (readonly [radius: number, height: number, rise?: number])[];

  /** Shares of the half sizes, counterclockwise about the axis. */
  export type Outline = readonly (readonly [u: number, v: number])[];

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
  export type Measure = number | readonly [own: number, x: number];

  /** A cell within the cell. */
  export interface IPiece {
    readonly dress: Dress;
    readonly size: readonly [x: Measure, y: Measure, z: Measure];
    /** Its middle from the cell's middle. The cell's middle where absent. */
    readonly at?: readonly [x: Measure, y: Measure, z: Measure];
    /** Degrees about X, then the turned Y, then the turned Z, about its own middle. */
    readonly turn?: Readonly<Partial<Record<Axis, number>>>;
    /** How many of it stand round local Y, the first one turned by a share of the pitch. */
    readonly round?: readonly [count: number, phase?: number];
  }
}

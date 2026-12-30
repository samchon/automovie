import type {
  IAutoMovieConstructionAxis,
  IAutoMovieMesh,
  IAutoMovieMeshGeometry,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDrawing,
  IAutoMovieSweep,
  IAutoMovieVector3,
} from "@automovie/interface";

import { declareProfileLoft } from "../../internal/profile-loft/declareProfileLoft";

type Bound<Value, D extends string> = IAutoMovieModelDeclaration.IBind<Value, D>;

/** Declare visible forms in the local axes of a rigid part or feature. */
export namespace AutoMovieArchetypeSketch {
  export type ISection<D extends string = string> = Bound<IAutoMovieModelDrawing.ISection, D>;

  /** A closed outline in section metres, with an optional curve to the next station. */
  export function section<D extends string = never>(
    station: IAutoMovieModelDeclaration.IExpression<D>,
    outline: ISection<D>["outline"],
    curve?: ISection<D>["curve"],
  ): ISection<D> {
    return curve === undefined ? { station, outline } : { station, outline, curve };
  }

  /** Loft one outline through increasing stations. The default section plane is XZ at height Y. */
  export function loft<D extends string = never>(
    sections: readonly ISection<D>[],
    axis?: Bound<IAutoMovieConstructionAxis, D>,
  ): Bound<IAutoMovieModelDrawing.ILoft, D> {
    return declareProfileLoft(sections, axis);
  }

  /** Carry the sections along a spine given in local metres. */
  export function sweep<D extends string = never>(
    sweep: Bound<IAutoMovieSweep, D>,
  ): Bound<IAutoMovieModelDrawing.ISweep, D> {
    return { type: "sweep", sweep };
  }

  /**
   * Turn radius and height pairs in metres around local Y, from bottom to top. A profile
   * that ends at its first point is a hollow ring, up its outside and down its inside.
   *
   * @param arc Degrees it covers from +X toward +Z, the whole circle when absent.
   */
  export function revolve<D extends string = never>(
    profile: Bound<IAutoMovieModelDrawing.IRevolve, D>["profile"],
    arc?: Bound<IAutoMovieModelDrawing.IRevolve, D>["arc"],
  ): Bound<IAutoMovieModelDrawing.IRevolve, D> {
    return { type: "revolve", profile, ...(arc && { arc }) };
  }

  /** Cut the edges of a centred box back by the same inset in metres. */
  export function bevel<D extends string = never>(
    box: Bound<Omit<IAutoMovieModelDrawing.IBevel, "type">, D>,
  ): Bound<IAutoMovieModelDrawing.IBevel, D> {
    return { type: "bevel", ...box };
  }

  /** A block with round edges and corners, centred at the origin. */
  export interface IPadded<D extends string = string> {
    readonly width: IAutoMovieModelDeclaration.IExpression<D>;
    readonly height: IAutoMovieModelDeclaration.IExpression<D>;
    readonly depth: IAutoMovieModelDeclaration.IExpression<D>;
    /** Axis between its two ends, Y when absent. */
    readonly along?: "x" | "y" | "z";
    /** End radius in metres. Its diameter fits strictly within each side and the length below the crown. */
    readonly round: IAutoMovieModelDeclaration.IExpression<D>;
    /** Radius of the four edges from end to end, less than half of either side. The same when absent. */
    readonly corner?: IAutoMovieModelDeclaration.IExpression<D>;
    /** Rise of the positive end in metres, included in the length. */
    readonly crown?: IAutoMovieModelDeclaration.IExpression<D>;
  }

  /** Round off a block, as a cushion, a mattress or a moulded housing. */
  export function padded<D extends string = never>(
    block: IPadded<D>,
  ): Bound<IAutoMovieModelDrawing.IPadded, D> {
    return { type: "padded", ...block };
  }

  /** A round tube or rod through straight runs and bends. */
  export interface ITube<D extends string = string> {
    readonly start: Bound<IAutoMovieVector3, D>;
    /** Positive runs in metres along unit directions. Consecutive runs may not reverse. */
    readonly runs: readonly {
      readonly toward: IAutoMovieVector3;
      readonly length: IAutoMovieModelDeclaration.IExpression<D>;
    }[];
    readonly radius: IAutoMovieModelDeclaration.IExpression<D>;
    /** Metres each bend takes from both adjacent runs. Omit for sharp corners.
     * Each run must accommodate its bends, whose radii must exceed the tube radius.
     */
    readonly setback?: IAutoMovieModelDeclaration.IExpression<D>;
  }

  /** Bend a round tube along its runs, as a rail, a bail handle or a frame. */
  export function tube<D extends string = never>(
    tube: ITube<D>,
  ): Bound<IAutoMovieModelDrawing.ITube, D> {
    return { type: "tube", ...tube };
  }

  /**
   * Show one part by several closed bodies, which may touch or run into each other. Each
   * takes its place by `offset`, `turn` and `reach` as an anchor does.
   */
  export function group<D extends string = never>(
    bodies: Bound<IAutoMovieModelDrawing.IGroup, D>["bodies"],
  ): Bound<IAutoMovieModelDrawing.IGroup, D> {
    return { type: "group", bodies };
  }

  /** Use explicit rigid triangles in local metres. */
  export function mesh(mesh: IAutoMovieMesh): IAutoMovieMeshGeometry {
    return { type: "mesh", mesh };
  }
}

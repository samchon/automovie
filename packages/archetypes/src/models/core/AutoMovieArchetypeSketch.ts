import type {
  IAutoMovieConstructionAxis,
  IAutoMovieConstructionLoft,
  IAutoMovieMesh,
  IAutoMovieMeshGeometry,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDrawing,
  IAutoMovieSweep,
  IAutoMovieVector3,
} from "@automovie/interface";

import { bentTube } from "../../internal/detail-forms/bentTube";
import { paddedBody } from "../../internal/detail-forms/paddedBody";
import { declareProfileLoft } from "../../internal/profile-loft/declareProfileLoft";

type Bound<Value, D extends string> = IAutoMovieModelDeclaration.IBind<Value, D>;

/** Declare visible forms in the local axes of a rigid part or feature. */
export namespace AutoMovieArchetypeSketch {
  export type ISection<D extends string = string> = Bound<IAutoMovieConstructionLoft.ISection, D>;

  /** A closed outline in section metres. A single knot closes an end to a point. */
  export function section<D extends string = never>(
    station: IAutoMovieModelDeclaration.IExpression<D>,
    outline: ISection<D>["outline"],
  ): ISection<D> {
    return { station, outline };
  }

  /** Loft one outline through increasing stations. The default section plane is XZ at height Y. */
  export function loft<D extends string = never>(
    sections: readonly ISection<D>[],
    axis?: Bound<IAutoMovieConstructionAxis, D>,
  ): Bound<IAutoMovieConstructionLoft, D> {
    return declareProfileLoft(sections, axis);
  }

  /** Draw from the front and side outlines with the stated fullness between their extremes. */
  export function views<D extends string = never>(
    view: Bound<Omit<IAutoMovieModelDrawing.IView, "type">, D>,
  ): Bound<IAutoMovieModelDrawing.IView, D> {
    return { type: "view", ...view };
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
    /** Radius of the edges at both ends in metres, less than half the length between the ends. */
    readonly round: IAutoMovieModelDeclaration.IExpression<D>;
    /** Radius of the four edges from end to end, less than half of either side. The same when absent. */
    readonly corner?: IAutoMovieModelDeclaration.IExpression<D>;
    /** How far the middle of the upper end stands over its edges, a part of the length. */
    readonly crown?: IAutoMovieModelDeclaration.IExpression<D>;
  }

  /** Round off a block, as a cushion, a mattress or a moulded housing. */
  export function padded<D extends string = never>(block: IPadded<D>): Bound<IAutoMovieModelDrawing.ISweep, D> {
    return paddedBody(block);
  }

  /** A round tube or rod through straight runs and bends. */
  export interface ITube<D extends string = string> {
    readonly start: Bound<IAutoMovieVector3, D>;
    /** Straight runs from corner to corner, each in a direction of length 1. */
    readonly runs: readonly {
      readonly toward: IAutoMovieVector3;
      readonly length: IAutoMovieModelDeclaration.IExpression<D>;
    }[];
    readonly radius: IAutoMovieModelDeclaration.IExpression<D>;
    /** Length each bend takes from the runs on both sides of its corner. Absent, corners are sharp. */
    readonly setback?: IAutoMovieModelDeclaration.IExpression<D>;
  }

  /** Bend a round tube along its runs, as a rail, a bail handle or a frame. */
  export function tube<D extends string = never>(tube: ITube<D>): Bound<IAutoMovieModelDrawing.IGroup, D> {
    return bentTube(tube);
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

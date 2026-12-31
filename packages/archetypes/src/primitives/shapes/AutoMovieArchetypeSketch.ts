import type {
  IAutoMovieConstructionAxis,
  IAutoMovieMesh,
  IAutoMovieMeshGeometry,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDrawing,
  IAutoMoviePartCage,
  IAutoMoviePartWeb,
  IAutoMovieSweep,
  IAutoMovieVector3,
} from "@automovie/interface";

import { declareSketchBevel } from "../../internal/primitives/sketch/declareSketchBevel";
import { declareSketchCage } from "../../internal/primitives/sketch/declareSketchCage";
import { declareSketchCover } from "../../internal/primitives/sketch/declareSketchCover";
import { declareSketchGroup } from "../../internal/primitives/sketch/declareSketchGroup";
import { declareSketchLoft } from "../../internal/primitives/sketch/declareSketchLoft";
import { declareSketchMesh } from "../../internal/primitives/sketch/declareSketchMesh";
import { declareSketchPadded } from "../../internal/primitives/sketch/declareSketchPadded";
import { declareSketchRevolve } from "../../internal/primitives/sketch/declareSketchRevolve";
import { declareSketchSection } from "../../internal/primitives/sketch/declareSketchSection";
import { declareSketchSweep } from "../../internal/primitives/sketch/declareSketchSweep";
import { declareSketchTube } from "../../internal/primitives/sketch/declareSketchTube";
import { declareSketchWeb } from "../../internal/primitives/sketch/declareSketchWeb";

type Bound<Value, D extends string> = IAutoMovieModelDeclaration.IBind<Value, D>;

/** Declare visible forms, cages and webs in the local axes of a rigid part or feature. */
export namespace AutoMovieArchetypeSketch {
  /** One drawn section bound to a dimension of the enclosing draw. */
  export type ISection<D extends string = string> = Bound<IAutoMovieModelDrawing.ISection, D>;

  /** A closed outline in section metres, with an optional curve to the next section. */
  export function section<D extends string = never>(
    station: IAutoMovieModelDeclaration.IExpression<D>,
    outline: ISection<D>["outline"],
    curve?: ISection<D>["curve"],
  ): ISection<D> {
    return declareSketchSection(station, outline, curve);
  }

  /** Loft one outline through increasing stations. The default section plane is XZ at height Y. */
  export function loft<D extends string = never>(
    sections: readonly ISection<D>[],
    axis?: Bound<IAutoMovieConstructionAxis, D>,
  ): Bound<IAutoMovieModelDrawing.ILoft, D> {
    return declareSketchLoft(sections, axis);
  }

  /** Carry the sections along a spine given in local metres. */
  export function sweep<D extends string = never>(
    sweep: Bound<IAutoMovieSweep, D>,
  ): Bound<IAutoMovieModelDrawing.ISweep, D> {
    return declareSketchSweep(sweep);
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
    return declareSketchRevolve(profile, arc);
  }

  /** Cut the edges of a centred box back by the same inset in metres. */
  export function bevel<D extends string = never>(
    box: Bound<Omit<IAutoMovieModelDrawing.IBevel, "type">, D>,
  ): Bound<IAutoMovieModelDrawing.IBevel, D> {
    return declareSketchBevel(box);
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
    return declareSketchPadded(block);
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
    /**
     * Metres each bend takes from both adjacent runs. Omit for sharp corners.
     * Each run must accommodate its bends, whose radii must exceed the tube radius.
     */
    readonly setback?: IAutoMovieModelDeclaration.IExpression<D>;
  }

  /** Bend a round tube along its runs, as a rail, a bail handle or a frame. */
  export function tube<D extends string = never>(
    tube: ITube<D>,
  ): Bound<IAutoMovieModelDrawing.ITube, D> {
    return declareSketchTube(tube);
  }

  /** Static subdivision surface declared as vertices, polygon faces and optional sharp edges. */
  export function cage(input: IAutoMoviePartCage): IAutoMoviePartCage {
    return declareSketchCage(input);
  }

  /** Articulated surface spanning lines of child ports that move against each other. */
  export type IWeb<D extends string = string> = Bound<IAutoMoviePartWeb, D>;

  /** Closed web drawn around the outer surfaces of named sectors. */
  export type IWebCover<D extends string = string> = Bound<IAutoMoviePartWeb.ICover, D>;

  /** Declare a web stretched between lines of places. */
  export function web<D extends string = never>(input: IWeb<D>): IWeb<D> {
    return declareSketchWeb(input);
  }

  /** Declare a closed web over named coaxial sectors. */
  export function cover<D extends string = never>(input: IWebCover<D>): IWebCover<D> {
    return declareSketchCover(input);
  }

  /**
   * Show one part by several closed bodies, which may touch or run into each other. Each
   * takes its place by `offset`, `turn` and `reach` as an anchor does.
   */
  export function group<D extends string = never>(
    bodies: Bound<IAutoMovieModelDrawing.IGroup, D>["bodies"],
  ): Bound<IAutoMovieModelDrawing.IGroup, D> {
    return declareSketchGroup(bodies);
  }

  /** Use explicit rigid triangles in local metres. */
  export function mesh(mesh: IAutoMovieMesh): IAutoMovieMeshGeometry {
    return declareSketchMesh(mesh);
  }
}

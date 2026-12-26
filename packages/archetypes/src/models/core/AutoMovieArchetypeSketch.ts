import type {
  IAutoMovieConstructionAxis,
  IAutoMovieConstructionLoft,
  IAutoMovieMesh,
  IAutoMovieMeshGeometry,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDrawing,
  IAutoMovieSweep,
} from "@automovie/interface";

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

  /** Turn radius and height pairs in metres around local Y, from bottom to top. */
  export function revolve<D extends string = never>(
    profile: Bound<IAutoMovieModelDrawing.IRevolve, D>["profile"],
  ): Bound<IAutoMovieModelDrawing.IRevolve, D> {
    return { type: "revolve", profile };
  }

  /** Cut the edges of a centred box back by the same inset in metres. */
  export function bevel<D extends string = never>(
    box: Bound<Omit<IAutoMovieModelDrawing.IBevel, "type">, D>,
  ): Bound<IAutoMovieModelDrawing.IBevel, D> {
    return { type: "bevel", ...box };
  }

  /** Use explicit rigid triangles in local metres. */
  export function mesh(mesh: IAutoMovieMesh): IAutoMovieMeshGeometry {
    return { type: "mesh", mesh };
  }
}

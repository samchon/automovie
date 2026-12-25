import type {
  AutoMovieVector3Tuple,
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import { solidMeshCreate } from "../../internal/solid-mesh/solidMeshCreate";
import { solidMeshEvaluate } from "../../internal/solid-mesh/solidMeshEvaluate";
import { solidMeshFace } from "../../internal/solid-mesh/solidMeshFace";
import type { IAutoMovieSolidMesh } from "./IAutoMovieSolidMesh";
import type { IAutoMovieSolidMeshPlan } from "./IAutoMovieSolidMeshPlan";

/** Indexed source surfaces with authoritative shared boundary identities. */
export namespace AutoMovieGeometrySolidMesh {
  /** Allocate an empty, detached mutable mesh. */
  export function create(): IAutoMovieSolidMesh.IMesh {
    return solidMeshCreate();
  }

  /**
   * Append an admitted constrained source face and return its native domain
   * boundaries.
   */
  export function face(
    mesh: IAutoMovieSolidMesh.IMesh,
    input: IAutoMovieSolidMesh.IFace,
  ): IAutoMovieResult<IAutoMovieSolidMesh.IOpen[], IAutoMovieGeometryError | IAutoMovieSolidMeshPlan.IError, IAutoMovieSolidMesh.IOpen[] | null> {
    return solidMeshFace(mesh, input);
  }

  /** Replay a vertex using its own stored evaluating owner. */
  export function evaluate(
    mesh: IAutoMovieSolidMesh.IMesh,
    index: number,
  ): IAutoMovieResult<AutoMovieVector3Tuple, IAutoMovieGeometryError, null> {
    return solidMeshEvaluate(mesh, index);
  }
}

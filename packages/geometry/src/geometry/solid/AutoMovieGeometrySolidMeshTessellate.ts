import type {
  AutoMovieVector3Tuple,
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import { solidMeshTessellateBridge } from "../../internal/solid-mesh/solidMeshTessellateBridge";
import { solidMeshTessellateClose } from "../../internal/solid-mesh/solidMeshTessellateClose";
import { solidMeshTessellatePoint } from "../../internal/solid-mesh/solidMeshTessellatePoint";
import { solidMeshTessellateSeam } from "../../internal/solid-mesh/solidMeshTessellateSeam";
import type { IAutoMovieSolidMesh } from "./IAutoMovieSolidMesh";
import type { IAutoMovieSolidSurface } from "./IAutoMovieSolidSurface";

/** Published seam strips, pole fans and explicit external-ring bridges. */
export namespace AutoMovieGeometrySolidMeshTessellate {
  /**
   * Read one boundary position in the surface's native frame and units.
   * A loft uses station in millimetres and phase in radians. Read its
   * position directly when available, including at collapsed ends. Only a
   * missing point reader calls the jet. A refused sample stays refused.
   *
   * @param surface The committed face's evaluator.
   * @param u First chart coordinate.
   * @param v Second chart coordinate.
   * @returns The evaluator's findings and borrowed position. Copy a retained
   *   tuple before the next callback, which may reuse its storage.
   */
  export function point(
    surface: IAutoMovieSolidSurface,
    u: number,
    v: number,
  ): IAutoMovieResult<AutoMovieVector3Tuple, IAutoMovieGeometryError, null> {
    return solidMeshTessellatePoint(surface, u, v);
  }

  /** Evaluate both source rails and the published blend's interior rows. */
  export function seam(
    mesh: IAutoMovieSolidMesh.IMesh,
    seam: IAutoMovieSolidMesh.ISeam,
  ): IAutoMovieResult<IAutoMovieSolidMesh.IJoined, IAutoMovieGeometryError, null> {
    return solidMeshTessellateSeam(mesh, seam);
  }

  /** Emit an endpoint fan opposite its positive native boundary traversal. */
  export function close(
    mesh: IAutoMovieSolidMesh.IMesh,
    triangles: readonly [number, number, number][],
    surface: IAutoMovieSolidSurface,
    inverted: boolean,
  ): void {
    return solidMeshTessellateClose(mesh, triangles, surface, inverted);
  }

  /** Join an explicit event ring to its admitted open endpoint cycle. */
  export function bridge(
    mesh: IAutoMovieSolidMesh.IMesh,
    ring: readonly number[],
    cycle: readonly number[],
    out: Readonly<AutoMovieVector3Tuple>,
  ): [number, number, number][] {
    return solidMeshTessellateBridge(mesh, ring, cycle, out);
  }
}

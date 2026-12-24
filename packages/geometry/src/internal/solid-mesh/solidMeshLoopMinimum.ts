
import { AutoMovieGeometrySolidVector } from "../../geometry/solid/AutoMovieGeometrySolidVector";
import { solidMeshLoopDistance } from "./solidMeshLoopDistance";
import type { IAutoMovieSolidMesh } from "../../geometry/solid/IAutoMovieSolidMesh";
import type { IAutoMovieSolidSurface } from "../../geometry/solid/IAutoMovieSolidSurface";

/** Read the live metric minimum after kept-side acceptance. */
export function solidMeshLoopMinimum(
  loop: Pick<IAutoMovieSolidMesh.ILoop, "chart">,
  u: number,
  v: number,
  jet: IAutoMovieSolidSurface.IJet,
  margin: number,
  period: number | undefined,
): boolean {
  const E: number = AutoMovieGeometrySolidVector.dot(jet.u, jet.u);
  const F: number = AutoMovieGeometrySolidVector.dot(jet.u, jet.v);
  const G: number = AutoMovieGeometrySolidVector.dot(jet.v, jet.v);
  return solidMeshLoopDistance(loop, u, v, E, F, G, period) >= margin;
}

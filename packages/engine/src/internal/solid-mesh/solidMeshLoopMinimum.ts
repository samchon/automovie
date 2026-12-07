import type {
  IAutoMovieSolidMesh,
  IAutoMovieSolidSurface,
} from "@automovie/interface";

import { AutoMovieEngineSolidVector } from "../../geometry/AutoMovieEngineSolidVector";
import { solidMeshLoopDistance } from "./solidMeshLoopDistance";

/** Read the live metric minimum after kept-side acceptance. */
export function solidMeshLoopMinimum(
  loop: Pick<IAutoMovieSolidMesh.ILoop, "chart">,
  u: number,
  v: number,
  jet: IAutoMovieSolidSurface.IJet,
  margin: number,
  period: number | undefined,
): boolean {
  const E: number = AutoMovieEngineSolidVector.dot(jet.u, jet.u);
  const F: number = AutoMovieEngineSolidVector.dot(jet.u, jet.v);
  const G: number = AutoMovieEngineSolidVector.dot(jet.v, jet.v);
  return solidMeshLoopDistance(loop, u, v, E, F, G, period) >= margin;
}

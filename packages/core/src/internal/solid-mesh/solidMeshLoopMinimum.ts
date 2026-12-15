import type {
  IAutoMovieSolidMesh,
  IAutoMovieSolidSurface,
} from "@automovie/interface";

import { AutoMovieCoreSolidVector } from "../../geometry/solid/AutoMovieCoreSolidVector";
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
  const E: number = AutoMovieCoreSolidVector.dot(jet.u, jet.u);
  const F: number = AutoMovieCoreSolidVector.dot(jet.u, jet.v);
  const G: number = AutoMovieCoreSolidVector.dot(jet.v, jet.v);
  return solidMeshLoopDistance(loop, u, v, E, F, G, period) >= margin;
}

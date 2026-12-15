import type { IAutoMovieVector3 } from "@automovie/interface";

import type {
  AutoMovieCoreXpbdBody,
} from "../../physics/solver/AutoMovieCoreXpbdBody";
import { cross as crossVector3, dot, subtract } from "../vectors/vector3";

/*
 * Directional point inverse mass `1/m + (r x n) . I^-1 (r x n)` with the
 * rotated full inertia; zero for a kinematic body.
 */
export function inverseMass(
  body: AutoMovieCoreXpbdBody,
  point: IAutoMovieVector3,
  normal: IAutoMovieVector3,
): number {
  if (!body.isDynamic()) return 0;
  const cross: IAutoMovieVector3 = crossVector3(
    subtract(point, body.worldCom()),
    normal,
  );
  return (
    body.inverseMass() +
    dot(cross, body.inverseInertia(cross))
  );
}

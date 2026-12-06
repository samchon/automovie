import type { IAutoMovieVector3 } from "@automovie/interface";
import { create } from "../vectors/vector3/create";
import { cross } from "../vectors/vector3/cross";
import { normalize } from "../vectors/vector3/normalize";
import { subtract } from "../vectors/vector3/subtract";

/**
 * A direction across a route's first leg for the section plane's first axis:
 * the leg crossed with `+Y`, or with `+X` when the leg is nearly vertical.
 */
export function across(route: readonly IAutoMovieVector3[]): IAutoMovieVector3 {
  const leg: IAutoMovieVector3 = normalize(
    subtract(route[1]!, route[0]!),
  );
  return cross(
    Math.abs(leg.y) < 0.9
      ? create(0, 1, 0)
      : create(1, 0, 0),
    leg,
  );
}

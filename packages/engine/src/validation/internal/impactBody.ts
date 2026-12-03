import { IAutoMovieBody, IAutoMovieVector3 } from "@automovie/interface";

import { DEFAULT_HARDNESS } from "./DEFAULT_HARDNESS";
import { DEFAULT_PENETRABILITY } from "./DEFAULT_PENETRABILITY";
import type { IImpactBody } from "./IImpactBody";

export function impactBody(
  body: IAutoMovieBody | null,
  vel: IAutoMovieVector3,
  node: string,
): IImpactBody {
  if (body === null || body === undefined)
    throw new Error(
      `actor "${node}" has no authored body for collision response`,
    );
  const restitution: number | undefined = body.restitution;
  if (restitution === undefined)
    throw new Error(
      `body "${node}" has no declared restitution for collision response`,
    );
  return {
    mass: body.mass,
    velocity: vel,
    restitution,
    hardness: DEFAULT_HARDNESS,
    penetrability: DEFAULT_PENETRABILITY,
  };
}

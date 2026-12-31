import type {
  IAutoMovieGroundQueryPoint,
  IAutoMovieWorldGroundSample,
  IAutoMovieWorldSurface,
} from "@automovie/interface";

import { prepareGroundUnder } from "../surface-ground/prepareGroundUnder";
import { shareWorldSurfaceData } from "./shareWorldSurfaceData";

/** Prepare the ground under a point of the surfaces of a world. */
export function prepareWorldGround(
  surfaces: readonly IAutoMovieWorldSurface[],
  prepare = shareWorldSurfaceData(),
): ReturnType<typeof prepareGroundUnder> & {
  sample: (point: IAutoMovieGroundQueryPoint) => IAutoMovieWorldGroundSample | null;
} {
  const rows = surfaces.map((surface, index) => {
    const { bounds, place, rule } = prepare(surface, index);
    return {
      bounds,
      contains: ({ x, z }: IAutoMovieGroundQueryPoint): boolean => place(x, z) !== "outside",
      height: rule.height,
      probe: rule.probe ?? ((x: number, z: number) => {
        const height: number = rule.height(x, z);
        return { height, normal: () => rule.sample(x, z, height).normal };
      }),
    };
  });
  const under = prepareGroundUnder(rows, true);
  function sample(point: IAutoMovieGroundQueryPoint): IAutoMovieWorldGroundSample | null {
    const hit = under(point, true);
    if (hit === null) return null;
    return { height: hit.height, normal: hit.normal!() };
  }
  return Object.assign(under, { sample });
}

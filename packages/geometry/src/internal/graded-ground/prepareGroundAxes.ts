import type { IAutoMovieHeightRule } from "@automovie/interface";

/** Turn between the world plan and axes that start at one place and may be turned there. */
export function prepareGroundAxes(
  origin: IAutoMovieHeightRule.IBedCorner, along: IAutoMovieHeightRule.IBedCorner = {
    x: 1,
    z: 0,
  },
): {
  /** Metres along both axes to the world. */
  readonly world: (u: number, v: number) => IAutoMovieHeightRule.IBedCorner;
  /** A place of the world to metres along both axes. */
  readonly own: (x: number, z: number) => IAutoMovieHeightRule.IBedCorner;
  /** A climb along both axes to one along the world's. */
  readonly climb: (u: number, v: number) => IAutoMovieHeightRule.IBedCorner;
} {
  const climb = (u: number, v: number): IAutoMovieHeightRule.IBedCorner => ({
    x: along.x * u - along.z * v,
    z: along.z * u + along.x * v,
  });
  return {
    climb,
    world: (u, v) => {
      const { x, z } = climb(u, v);
      return { x: origin.x + x, z: origin.z + z };
    },
    own: (x, z) => {
      const [dx, dz]: [number, number] = [x - origin.x, z - origin.z];
      return { x: along.x * dx + along.z * dz, z: along.x * dz - along.z * dx };
    },
  };
}

import type {
  IAutoMovieModelPlaceSurface,
  IAutoMovieModelSite,
} from "@automovie/interface";

import { circleCorners } from "../affordance-admission/circleCorners";

/**
 * A stated surface as points, with its sizes read by whoever knows what gives them.
 *
 * @param length A size along one axis of the surface, metres.
 * @param radius A radius, metres.
 */
export function sizedSurface(
  stated: Exclude<IAutoMovieModelSite.Surface, IAutoMovieModelSite.IFacing>,
  length: (size: IAutoMovieModelSite.Size, axis: "x" | "z") => number,
  radius: (size: IAutoMovieModelSite.Size) => number,
): IAutoMovieModelPlaceSurface {
  if (
    stated.type === "point" ||
    stated.type === "line" ||
    stated.type === "patch"
  )
    return stated;
  const laid = stated.frame && { frame: stated.frame };
  switch (stated.type) {
    case "span": {
      const half: number = length(stated.length, "x") / 2;
      return {
        ...laid,
        type: "line",
        points: [
          { x: 0 - half, y: 0, z: 0 },
          { x: half, y: 0, z: 0 },
        ],
        closed: false,
        radius: stated.radius === undefined ? 0 : radius(stated.radius),
      };
    }
    case "rectangle": {
      const x: number = length(stated.width, "x") / 2;
      const z: number = length(stated.depth, "z") / 2;
      return {
        ...laid,
        type: "patch",
        outline: [
          { x: 0 - x, z: 0 - z },
          { x, z: 0 - z },
          { x, z },
          { x: 0 - x, z },
        ],
      };
    }
    case "round": {
      const outline = circleCorners(radius(stated.radius));
      return stated.thickness === undefined
        ? { ...laid, type: "patch", outline }
        : {
            ...laid,
            type: "line",
            points: outline.map(({ x, z }) => ({ x, y: 0, z })),
            closed: true,
            radius: length(stated.thickness, "z") / 2,
          };
    }
  }
}

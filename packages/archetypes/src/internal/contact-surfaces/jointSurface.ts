import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelJointTravel,
} from "@automovie/interface";

import { scaled } from "../authored-measures/scaled";
import { circlePoints } from "./circlePoints";

/**
 * The surface at which a joint is taken itself, from the sizes its author states, in the
 * joint's own frame with `+Y` outward: a rectangle for a `width` and a `depth`, such as a
 * tread, and a rim for a `radius` whose thickness is the `aperture`.
 *
 * A rim of 24 points misses its circle by 0.9 % of the radius.
 *
 * @param joint The joint as its author declares it.
 * @returns Its surface, or `undefined` where the joint is taken at a point.
 */
export function jointSurface({ width, depth, radius, aperture }: Joint): Joint["surface"] {
  if (width !== undefined && depth !== undefined) {
    const [left, right, back, front] = [...ends(width), ...ends(depth)];
    return {
      type: "patch",
      outline: [
        { x: left, z: back },
        { x: right, z: back },
        { x: right, z: front },
        { x: left, z: front },
      ],
    };
  }
  if (radius === undefined || aperture === undefined) return undefined;
  return {
    type: "line",
    points: circlePoints(radius, RIM_POINTS).map(({ x, z }) => ({ x, y: 0, z })),
    closed: true,
    radius: ends(aperture)[1],
  };
}
type Joint = IAutoMovieModelDeclaration.INode<IAutoMovieModelJointTravel, string>;

type Bind = IAutoMovieModelDeclaration.IBind<number, string>;

/** Points of the polygon that stands for a wheel's rim. */
const RIM_POINTS: number = 24;

/** Both ends of a size about its middle. */
function ends(size: Bind): readonly [Bind, Bind] {
  return typeof size === "number"
    ? [-0.5 * size, 0.5 * size]
    : [scaled(-0.5, size), scaled(0.5, size)];
}

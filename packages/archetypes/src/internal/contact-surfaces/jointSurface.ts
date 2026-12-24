import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelJointTravel,
} from "@automovie/interface";

import { scaled } from "../authored-measures/scaled";
import { circlePoints } from "./circlePoints";
import { roundFace } from "./roundFace";

/**
 * The surface at which a joint is taken itself, from the sizes its author states,
 * in the joint's own frame with `+Y` outward: a rectangle for what is trodden on,
 * a rim with its thickness for what is turned by its edge, and a round face for
 * what is pressed or turned at its middle.
 *
 * A rim of 24 points misses its circle by 0.9 % of the radius.
 *
 * @param joint The joint as its author declares it.
 * @returns Its surface, or `undefined` where the joint is taken at a point.
 */
export function jointSurface(joint: Joint): Joint["surface"] {
  const { width, depth, radius, aperture } = joint;
  switch (joint.kind) {
    case "pedal": {
      if (width === undefined || depth === undefined) return undefined;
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
    case "wheel":
      return radius === undefined
        ? undefined
        : {
            type: "line",
            points: circlePoints(radius, RIM_POINTS).map(({ x, z }) => ({
              x,
              y: 0,
              z,
            })),
            closed: true,
            radius: aperture === undefined ? 0 : ends(aperture)[1],
          };
    case "knob":
    case "button":
    case "trigger":
      return radius === undefined ? undefined : roundFace(radius);
    case "hinge":
    case "slider":
    case "crank":
      return undefined;
  }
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

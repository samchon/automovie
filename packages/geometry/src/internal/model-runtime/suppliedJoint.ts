import type {
  IAutoMovieModelProducts,
  IAutoMovieRigFreedom,
  IAutoMovieRigJointMotion,
} from "@automovie/interface";

import { cross, length, normalize } from "../vectors/vector3";

/**
 * Say with the coordinates of a model how a joint of a rig moves its link.
 *
 * The product lists its axes from the child to the parent, and a ball has three turns.
 * One turn after another is a ball whose third axis is held. Axes that no joint of a
 * model has are told, and the link then stands at rest in the reads of the model alone.
 *
 * @param tell Hears of them.
 */
export function suppliedJoint(
  motion: IAutoMovieRigJointMotion,
  tell: (reason: string) => void,
): Pick<IAutoMovieModelProducts.IJoint, "axes" | "kind"> {
  if (motion.type === "ball")
    return {
      kind: "ball",
      axes: [
        turn("flexion", motion.side, motion.x),
        turn("abduction", cross(motion.axis, motion.side), motion.y),
        turn("twist", motion.axis, motion.twist),
      ],
    };
  const [first, second, third, ...more] = motion.axes;
  if (first && !second) {
    const slides: boolean = first.motion === "slide";
    return {
      kind: slides ? "slider" : "hinge",
      axes: [
        {
          ...turn("travel", first.direction, first),
          unit: slides ? "m" : "deg",
        },
      ],
    };
  }
  if (
    first &&
    second &&
    more.length === 0 &&
    motion.axes.every((axis) => axis.motion === "turn")
  ) {
    if (third)
      return {
        kind: "ball",
        axes: [
          turn("flexion", third.direction, third),
          turn("abduction", second.direction, second),
          turn("twist", first.direction, first),
        ],
      };
    const across = cross(first.direction, second.direction);
    if (length(across) > 0)
      return {
        kind: "ball",
        axes: [
          turn("flexion", second.direction, second),
          { channel: "abduction", direction: normalize(across), unit: "deg", range: [0, 0] },
          turn("twist", first.direction, first),
        ],
      };
  }
  tell(
    "A model poses a slide, a turn or up to three turns about different axes. The rig keeps this joint as it is stated.",
  );
  return { kind: "ball", axes: [] };
}

function turn(
  channel: string,
  direction: IAutoMovieModelProducts.IAxis["direction"],
  { range }: Pick<IAutoMovieRigFreedom, "range">,
): IAutoMovieModelProducts.IAxis {
  return {
    channel,
    direction,
    unit: "deg",
    range: range && [range.least, range.most],
  };
}

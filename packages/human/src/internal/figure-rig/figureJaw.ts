import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieRigCoupling,
  IAutoMovieRigJoint,
  IAutoMovieRigLink,
} from "@automovie/interface";

import type { IHumanFigure } from "./IHumanFigure";
import { NO_MASS } from "./NO_MASS";
import { figurePart } from "./figurePart";

/**
 * The jaw as a part of the head that opens, tied to the weight that opens the drawn mouth.
 *
 * `flexion` opens it from the closed mouth, about the hinge that the skin has. The weight
 * `jawOpen` and the angle are one motion under two names, so a face and a bite can both
 * state it. Its solids and its mass belong to the head. A slide to a side or ahead stays a
 * weight. The axis is read in the posture of the skin, whose head stands as in the T-pose.
 * A person whose hinge cannot be placed has none.
 */
export function figureJaw({ solids, joints, segments, jaw }: Pick<IHumanFigure, "solids" | "joints" | "segments" | "jaw">): {
  readonly links: readonly IAutoMovieRigLink[];
  readonly joints: readonly IAutoMovieRigJoint[];
  readonly couplings: readonly IAutoMovieRigCoupling[];
} {
  const place = joints.find(({ bone }) => bone === "jaw");
  if (jaw === null || place === undefined)
    return { links: [], joints: [], couplings: [] };
  const { bone: parent, origin } = figurePart(solids, "head").carrier;
  const [x, y, z] = place.position;
  const { min: least, max: most } = jaw.range.flexion;
  return {
    links: [{ id: "jaw", mass: segments && NO_MASS, solids: [] }],
    joints: [
      {
        id: "jaw",
        parent,
        child: "jaw",
        frame: {
          position: AutoMovieGeometryVector3.subtract({ x, y, z }, origin),
          rotation: AutoMovieGeometryQuaternion.identity(),
        },
        motion: {
          type: "axes",
          axes: [
            {
              id: "flexion",
              motion: "turn",
              direction: AutoMovieGeometryVector3.normalize(jaw.axes.flexion),
              range: { least, most },
              rest: 0,
            },
          ],
        },
      },
    ],
    couplings: [
      {
        type: "table",
        id: "jaw.opening",
        leader: { of: "jawOpen" },
        follower: { of: "jaw", axis: "flexion" },
        rows: [
          { leader: 0, follower: 0 },
          { leader: 1, follower: most },
        ],
      },
    ],
  };
}

import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieRigJoint,
  IAutoMovieRigLink,
  IAutoMovieRigRange,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_EYE_LIMIT } from "../eye-rig/HUMAN_EYE_LIMIT";
import type { IHumanFigure } from "./IHumanFigure";
import { NO_MASS } from "./NO_MASS";
import { eyeCentres } from "./eyeCentres";
import { figurePart } from "./figurePart";

/**
 * Both eyes as parts of the head that turn, so that a motion can aim them.
 *
 * The line of sight is the `+Z` of an eye. `twist` turns it toward the left of the person
 * and `flexion` down, in the order and with the ranges that the skin has. An eye
 * does not roll about its line of sight. Its solids and its mass belong to the head. A
 * person without measured eyes has none.
 */
export function figureEyes({ solids, joints, segments, eyeTurn }: Pick<IHumanFigure, "solids" | "joints" | "segments" | "eyeTurn">): {
  readonly links: readonly IAutoMovieRigLink[];
  readonly joints: readonly IAutoMovieRigJoint[];
} {
  const centres = eyeCentres(joints);
  if (centres === null) return { links: [], joints: [] };
  const { bone: parent, origin } = figurePart(solids, "head").carrier;
  const { down, up, outer, inner } = { ...HUMAN_EYE_LIMIT, ...eyeTurn };
  const eyes: readonly { readonly id: string; readonly centre: IAutoMovieVector3; readonly aside: IAutoMovieRigRange }[] = [
    { id: "leftEye", centre: centres[0], aside: { least: -inner, most: outer } },
    {
      id: "rightEye",
      centre: centres[1],
      aside: { least: -outer, most: inner },
    },
  ];
  return {
    links: eyes.map(({ id }) => ({ id, mass: segments && NO_MASS, solids: [] })),
    joints: eyes.map(({ id, centre, aside }) => ({
      id,
      parent,
      child: id,
      frame: {
        position: AutoMovieGeometryVector3.subtract(centre, origin),
        rotation: AutoMovieGeometryQuaternion.identity(),
      },
      motion: {
        type: "axes",
        axes: [
          {
            id: "twist",
            motion: "turn",
            direction: { x: 0, y: 1, z: 0 },
            range: aside,
            rest: 0,
          },
          {
            id: "flexion",
            motion: "turn",
            direction: { x: 1, y: 0, z: 0 },
            range: { least: -up, most: down },
            rest: 0,
          },
        ],
      },
    })),
  };
}

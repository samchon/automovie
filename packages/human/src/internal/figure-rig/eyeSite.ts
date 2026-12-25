import {
  AutoMovieGeometryRotationOperations,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type { IAutoMovieRigSite, IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieHumanRigIds } from "../../skeleton/rig/AutoMovieHumanRigIds";
import type { IHumanFigure } from "./IHumanFigure";
import { eyeCentres } from "./eyeCentres";
import { figurePart } from "./figurePart";

/**
 * Elevation of the upper lash line and upper eyelid above the eyeball centre,
 * as shares of the distance from globe centre to corneal apex.
 *
 * ESTIMATE: 0.35 places the lash line near the midpoint of an open upper
 * palpebral fissure (~4.3 mm above centre on a 12.4 mm apex); 0.70 places the
 * eyelid midway over the upper globe dome toward the brow ridge.
 */
const LASH_ELEVATION: number = 0.35;
const LID_ELEVATION: number = 0.7;
const LID_FORWARD: number = Math.sqrt(1 - LID_ELEVATION * LID_ELEVATION);

/**
 * The point between both eyes, and each side's upper eyelid and lash line,
 * with `+Y` as outward normal. A person without measured eyes has none.
 */
export function eyeSite(
  { solids, joints }: Pick<IHumanFigure, "solids" | "joints">,
): readonly IAutoMovieRigSite[] {
  const eyes = eyeCentres(joints);
  if (eyes === null) return [];
  const { bone, origin } = figurePart(solids, "head").carrier;
  const ahead = AutoMovieGeometryRotationOperations.aimPlane(
    { x: 0, y: 1, z: 0 },
    { x: 0, y: 0, z: 1 },
    { x: 0, y: 0, z: 1 },
    { x: 0, y: 1, z: 0 },
    0,
  );
  const lidRotation = AutoMovieGeometryRotationOperations.aimPlane(
    { x: 0, y: 1, z: 0 },
    { x: 0, y: 0, z: 1 },
    { x: 0, y: LID_ELEVATION, z: LID_FORWARD },
    { x: 0, y: LID_FORWARD, z: -LID_ELEVATION },
    0,
  );
  const sideSites: IAutoMovieRigSite[] = (
    [
      ["left", eyes[0], AutoMovieHumanRigIds.SITES.leftEyelid, AutoMovieHumanRigIds.SITES.leftLashLine],
      ["right", eyes[1], AutoMovieHumanRigIds.SITES.rightEyelid, AutoMovieHumanRigIds.SITES.rightLashLine],
    ] as const
  ).flatMap(([side, centre, lidId, lashId]): readonly IAutoMovieRigSite[] => {
    const joint = joints.find((item) => item.bone === `${side}Eye`);
    const front: IAutoMovieVector3 = joint?.tip
      ? { x: joint.tip[0], y: joint.tip[1], z: joint.tip[2] }
      : centre;
    const radius: number = V.distance(centre, front);
    return [
      {
        id: lidId,
        material: AutoMovieHumanRigIds.SKIN,
        surface: { type: "point" },
        on: {
          type: "link",
          id: bone,
          frame: {
            position: {
              x: centre.x - origin.x,
              y: centre.y - origin.y + radius * LID_ELEVATION,
              z: centre.z - origin.z + radius * LID_FORWARD,
            },
            rotation: lidRotation,
          },
        },
      },
      {
        id: lashId,
        material: AutoMovieHumanRigIds.SKIN,
        surface: { type: "point" },
        on: {
          type: "link",
          id: bone,
          frame: {
            position: {
              x: centre.x - origin.x,
              y: centre.y - origin.y + radius * LASH_ELEVATION,
              z: front.z - origin.z,
            },
            rotation: ahead,
          },
        },
      },
    ];
  });
  return [
    {
      id: AutoMovieHumanRigIds.SITES.eyes,
      material: AutoMovieHumanRigIds.SKIN,
      surface: { type: "point" },
      on: {
        type: "link",
        id: bone,
        frame: {
          position: V.subtract(V.scale(V.add(eyes[0], eyes[1]), 0.5), origin),
          rotation: ahead,
        },
      },
    },
    ...sideSites,
  ];
}

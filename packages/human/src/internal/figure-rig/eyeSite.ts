import {
  AutoMovieGeometryRotationOperations,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieRigSite,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieHumanRigIds } from "../../skeleton/rig/AutoMovieHumanRigIds";
import { HUMAN_EYE_GLOBE_MEAN } from "../head/eye-globe/HUMAN_EYE_GLOBE_MEAN";
import { humanEyeGlobeDerive } from "../head/eye-globe/humanEyeGlobeDerive";
import { HUMAN_HEAD_ANATOMY_FACE } from "../head/head-anatomy/HUMAN_HEAD_ANATOMY_FACE";
import type { IHumanFigure } from "./IHumanFigure";
import { eyeCentres } from "./eyeCentres";
import { figurePart } from "./figurePart";

/**
 * Elevation of the upper lash line and upper eyelid above the eyeball centre,
 * as shares of the distance from globe centre to corneal apex.
 *
 * Derived from the published adult means: half the palpebral fissure height
 * (`HUMAN_HEAD_ANATOMY_FACE.palpebralFissureHeight`, Gao 2025) over the mean
 * corneal apex (`HUMAN_EYE_GLOBE_MEAN`, Bekerman 2014 & Chen 2016) sets the
 * upper lash margin; midway between that margin and the top of the globe sets
 * the upper eyelid dome.
 */
const MEAN_APEX: number = humanEyeGlobeDerive(HUMAN_EYE_GLOBE_MEAN).apex;
const MEAN_HALF_FISSURE: number =
  (HUMAN_HEAD_ANATOMY_FACE.palpebralFissureHeight.mean[0] +
    HUMAN_HEAD_ANATOMY_FACE.palpebralFissureHeight.mean[1]) / 4;
const LASH_ELEVATION: number = MEAN_HALF_FISSURE / MEAN_APEX;
const LID_ELEVATION: number =
  (MEAN_HALF_FISSURE + HUMAN_EYE_GLOBE_MEAN.radial) / 2 / MEAN_APEX;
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
    const radius: number = AutoMovieGeometryVector3.distance(centre, front);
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
          position: AutoMovieGeometryVector3.subtract(AutoMovieGeometryVector3.scale(AutoMovieGeometryVector3.add(eyes[0], eyes[1]), 0.5), origin),
          rotation: ahead,
        },
      },
    },
    ...sideSites,
  ];
}

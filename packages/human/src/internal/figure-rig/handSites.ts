import {
  AutoMovieGeometryRotationOperations,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieRigSite,
  IAutoMovieRigSurfacePatch,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieHumanRigIds } from "../../skeleton/rig/AutoMovieHumanRigIds";
import type { IHumanoidSurfaceFrame } from "../humanoid-surfaces/IHumanoidSurfaceFrame";
import { FIGURE_DIGITS } from "./FIGURE_DIGITS";
import type { IHumanFigure } from "./IHumanFigure";
import { disc } from "./disc";
import { figurePart } from "./figurePart";
import { hullPoints } from "./hullPoints";
import { jointTip } from "./jointTip";
import { prepareFigureLookup } from "./prepareFigureLookup";
import { rectangle } from "./rectangle";
import { restingFace } from "./restingFace";

/**
 * The surfaces of one hand: the palm, with `+Z` toward the fingers, and the tip of each
 * digit, with `+Y` along the last phalanx.
 *
 * The palm is the region of that name on the shared surfaces of the body, a disc in the
 * middle of the hand. Without it the palm is the face on which the hand rests on a flat
 * board. Palms look down in the T-pose.
 */
export function handSites(
  { solids: parts, joints: links, palms }: Pick<IHumanFigure, "solids" | "joints" | "palms">,
  side: "left" | "right",
): readonly IAutoMovieRigSite[] {
  const solids = prepareFigureLookup(parts, ({ carrier }) => carrier.bone);
  const joints = prepareFigureLookup(links, ({ bone }) => bone);
  const { SITES, SKIN } = AutoMovieHumanRigIds;
  const hand: IHumanFigure["solids"][number] = figurePart(
    solids,
    `${side}Hand`,
  );
  const fingers: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(
    figurePart(solids, `${side}MiddleProximal`).carrier.origin,
    hand.carrier.origin,
  );
  const contact = palms?.[side === "left" ? "palmLeft" : "palmRight"];
  const palm = contact ? region(contact) : resting();
  return [
    {
      id: SITES[`${side}Palm`], material: SKIN,
      on: { type: "link", id: hand.carrier.bone, frame: palm.frame }, surface: { type: "patch", outline: palm.outline },
    },
    ...FIGURE_DIGITS.map((digit): IAutoMovieRigSite => {
      const { carrier } = figurePart(solids, `${side}${digit}Distal`);
      const position: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(jointTip(joints, `${side}${digit}Distal`), carrier.origin);
      return {
        id: SITES[`${side}${digit}Tip`], material: SKIN, surface: { type: "point" },
        on: {
          type: "link", id: carrier.bone,
          frame: {
            position,
            rotation: AutoMovieGeometryRotationOperations.aimPlane(
              { x: 0, y: 1, z: 0 }, { x: 0, y: 0, z: 1 }, AutoMovieGeometryVector3.normalize(position), { x: 0, y: 1, z: 0 }, 0),
          },
        },
      };
    }),
  ];

  function region(
    { point, normal, radius }: IHumanoidSurfaceFrame,
  ): IPalm {
    return {
      frame: {
        position: point,
        rotation: AutoMovieGeometryRotationOperations.aimPlane(
          { x: 0, y: 1, z: 0 },
          { x: 0, y: 0, z: 1 },
          normal,
          fingers,
          0,
        ),
      },
      outline: disc(radius!),
    };
  }

  function resting(): IPalm {
    const { frame, width, length } = restingFace(
      hullPoints(hand),
      { x: 0, y: -1, z: 0 },
      AutoMovieGeometryVector3.normalize({ ...fingers, y: 0 }),
    );
    return { frame, outline: rectangle(width, -length / 2, length / 2) };
  }
}

interface IPalm {
  readonly frame: IAutoMovieRigidTransform;
  readonly outline: IAutoMovieRigSurfacePatch["outline"];
}

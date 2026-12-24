import { AutoMovieGeometryRotationOperations, AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieRigSite, IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieHumanRigIds } from "../../skeleton/rig/AutoMovieHumanRigIds";
import { FIGURE_DIGITS } from "./FIGURE_DIGITS";
import type { IHumanFigure } from "./IHumanFigure";
import type { IRestingFace } from "./IRestingFace";
import { figurePart } from "./figurePart";
import { hullPoints } from "./hullPoints";
import { rectangle } from "./rectangle";
import { restingFace } from "./restingFace";

/**
 * The surfaces of one hand: the palm, with `+Z` toward the fingers, and the tip of each
 * digit, with `+Y` along the last phalanx.
 *
 * Palms look down in the T-pose.
 */
export function handSites({ solids, joints }: Pick<IHumanFigure, "solids" | "joints">, side: "left" | "right"): readonly IAutoMovieRigSite[] {
  const { SITES, SKIN } = AutoMovieHumanRigIds;
  const hand: IHumanFigure["solids"][number] = figurePart(solids, `${side}Hand`);
  const fingers: IAutoMovieVector3 = V.subtract(figurePart(solids, `${side}MiddleProximal`).carrier.origin, hand.carrier.origin);
  const palm: IRestingFace = restingFace(hullPoints(hand), { x: 0, y: -1, z: 0 }, V.normalize({ ...fingers, y: 0 }));
  return [
    {
      id: SITES[`${side}Palm`], material: SKIN,
      on: { type: "link", id: hand.carrier.bone, frame: palm.frame },
      surface: { type: "patch", outline: rectangle(palm.width, -palm.length / 2, palm.length / 2) },
    },
    ...FIGURE_DIGITS.map((digit): IAutoMovieRigSite => {
      const { carrier } = figurePart(solids, `${side}${digit}Distal`);
      const tip = joints.find(({ bone }) => bone === carrier.bone)?.tip;
      if (!tip) throw new Error(`The figure has no measured tip of ${carrier.bone}.`);
      const position: IAutoMovieVector3 = V.subtract({ x: tip[0], y: tip[1], z: tip[2] }, carrier.origin);
      return {
        id: SITES[`${side}${digit}Tip`], material: SKIN, surface: { type: "point" },
        on: {
          type: "link", id: carrier.bone,
          frame: {
            position,
            rotation: AutoMovieGeometryRotationOperations.aimPlane(
              { x: 0, y: 1, z: 0 }, { x: 0, y: 0, z: 1 }, V.normalize(position), { x: 0, y: 1, z: 0 }, 0),
          },
        },
      };
    }),
  ];
}

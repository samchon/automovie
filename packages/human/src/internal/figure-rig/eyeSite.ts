import { AutoMovieGeometryRotationOperations, AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieRigSite, IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieHumanRigIds } from "../../skeleton/rig/AutoMovieHumanRigIds";
import type { IHumanFigure } from "./IHumanFigure";
import { figurePart } from "./figurePart";

/** The point between both eyes, with `+Y` ahead. A person without measured eyes has none. */
export function eyeSite({ solids, joints }: Pick<IHumanFigure, "solids" | "joints">): readonly IAutoMovieRigSite[] {
  const [left, right] = (["leftEye", "rightEye"] as const).map((eye): IAutoMovieVector3 | undefined => {
    const found = joints.find(({ bone }) => bone === eye);
    return found && { x: found.position[0], y: found.position[1], z: found.position[2] };
  });
  if (left === undefined || right === undefined) return [];
  const { bone, origin } = figurePart(solids, "head").carrier;
  return [{
    id: AutoMovieHumanRigIds.SITES.eyes, material: AutoMovieHumanRigIds.SKIN, surface: { type: "point" },
    on: {
      type: "link", id: bone,
      frame: {
        position: V.subtract(V.scale(V.add(left, right), 0.5), origin),
        rotation: AutoMovieGeometryRotationOperations.aimPlane(
          { x: 0, y: 1, z: 0 }, { x: 0, y: 0, z: 1 }, { x: 0, y: 0, z: 1 }, { x: 0, y: 1, z: 0 }, 0),
      },
    },
  }];
}

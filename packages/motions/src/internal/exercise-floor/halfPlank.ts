import type { AutoMovieHumanSide } from "@automovie/interface";

import type { IMatPose } from "./IMatPose";
import { FLAT } from "./FLAT";
import { PLUMB } from "./PLUMB";
import { keep } from "./keep";
import { SQUAT } from "./SQUAT";

/**
 * Halfway between the crouch and the plank: the plank's trunk, arms and the
 * leg already back, so that foot lands where the plank holds it, and the
 * other leg still tucked as the crouch holds it.
 */
export function halfPlank(back: AutoMovieHumanSide): IMatPose {
  const tucked: AutoMovieHumanSide = back === "left" ? "right" : "left";
  return {
    shape: [{ type: "straight", side: back }, ...PLUMB],
    prefer: {
      joints: {
        ...FLAT,
        ...keep(SQUAT, (bone: string): boolean => bone.startsWith(tucked)),
      },
    },
  };
}

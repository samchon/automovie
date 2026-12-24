import type { AutoMovieArchetypeWheelchair } from "../../models/vehicles/land/AutoMovieArchetypeWheelchair";
import { WHEELCHAIR_RECIPE_PLATE } from "./WHEELCHAIR_RECIPE_PLATE";
import { WHEELCHAIR_RECIPE_RIM } from "./WHEELCHAIR_RECIPE_RIM";
import { WHEELCHAIR_RECIPE_SEAT_PLANE } from "./WHEELCHAIR_RECIPE_SEAT_PLANE";

type Sizes = Readonly<Partial<Record<AutoMovieArchetypeWheelchair.Dimension, number>>>;

/**
 * What a chair is built of where its author states nothing, metres and degrees,
 * by the part of the chair that has it. The seat's tilt is the maker's and the
 * handrim's diameter a study's, as their own constants cite. The maker's sheet
 * prints none of the others, which are authored.
 */
export const WHEELCHAIR_REFERENCE: Readonly<
  Record<"chair" | "rims" | "locks" | "mounts", Sizes>
> = {
  chair: {
    seatTilt: WHEELCHAIR_RECIPE_SEAT_PLANE,
    seatThickness: 0.03,
    backThickness: 0.03,
    plateDepth: WHEELCHAIR_RECIPE_PLATE,
    plateThickness: 0.01,
    frameTube: 0.024,
    frameWall: 0.002,
    hangerTube: 0.02,
    gripDiameter: 0.028,
    gripLength: 0.12,
    armThickness: 0.03,
    tyreWidth: 0.025,
    tyreDepth: 0.025,
    wheelRim: 0.02,
    hubDiameter: 0.05,
    hubLength: 0.06,
    axleDiameter: 0.012,
    spokeDiameter: 0.004,
    casterWidth: 0.03,
    casterTrail: 0.045,
    casterRise: 0.03,
    casterLeg: 0.01,
    casterSetback: 0.04,
  },
  rims: { rimDiameter: WHEELCHAIR_RECIPE_RIM, rimTube: 0.019, rimGap: 0.012 },
  locks: {
    lockReach: 0.078,
    lockThrow: 0.03,
    lockShoe: 0.024,
    lockRise: 0.02,
    lockGrip: 0.024,
    lockGripLength: 0.1,
  },
  mounts: { postDiameter: 0.018, postDepth: 0.08, socketWall: 0.0045 },
};

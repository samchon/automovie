import type { AutoMovieArchetypeWheelchair } from "../../../../templates/vehicles/AutoMovieArchetypeWheelchair";

type Sizes = Readonly<Partial<Record<AutoMovieArchetypeWheelchair.Dimension, number>>>;

/**
 * What a chair is built of where its author states nothing, metres and degrees,
 * by the part of the chair that has it. The seat's tilt is the maker's and the
 * handrim's diameter that of a study's ergometer, which makes no claim about a
 * rim of the maker. The maker's sheet prints none of the others, which are
 * estimated.
 *
 * @reference [Karma Medical 2025 manual wheelchair specification](https://www.karmamedical.com/wp-content/uploads/2021/05/2025-Karma-Medical-Global-Manual-Wheelchair-Specification.pdf):
 *   p. 66, 6-degree seat tilt on every model.
 * @reference [J Rehabil Med, "Seat height"](https://www.medicaljournals.se/jrm/content/html/10.2340/16501977-0296):
 *   Methods, a handrim of 0.52 m.
 */
export const WHEELCHAIR_REFERENCE: Readonly<
  Record<"chair" | "rims" | "locks" | "mounts", Sizes>
> = {
  chair: {
    seatTilt: 6,
    seatThickness: 0.03,
    backThickness: 0.03,
    plateDepth: 0.13,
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
    armRear: 0.15,
    armFront: 0.6,
  },
  rims: { rimDiameter: 0.52, rimTube: 0.019, rimGap: 0.012, rimStay: 0.0095 },
  locks: {
    lockReach: 0.078,
    lockThrow: 0.03,
    lockShoe: 0.024,
    lockRise: 0.02,
    lockGrip: 0.024,
    lockGripLength: 0.1,
    lockBracket: 0.012,
    lockLever: 0.0144,
  },
  mounts: {
    postDiameter: 0.018,
    postDepth: 0.08,
    postFit: 0.0005,
    postCollar: 0.008,
    postLift: 0.02,
    socketWall: 0.0045,
    socketFloor: 0.01,
  },
};

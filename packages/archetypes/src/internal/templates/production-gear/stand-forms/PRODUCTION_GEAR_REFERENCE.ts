import type { AutoMovieArchetypeProductionGear } from "../../../../templates/props/AutoMovieArchetypeProductionGear";

export const PRODUCTION_GEAR_REFERENCE = {
  clapperboard: {
    width: 0.28,
    height: 0.22,
    thickness: 0.008,
    stickHeight: 0.035,
    clapTravel: 60,
    mass: 0.35,
  },
  boomPole: {
    diameter: 0.035,
    outerLength: 1.2,
    innerDiameter: 0.028,
    innerLength: 1.1,
    extension: 0.9,
    micDiameter: 0.05,
    micLength: 0.2,
    mass: 1.1,
  },
  tripodCameraRig: {
    headHeight: 1.25,
    spread: 0.9,
    legDiameter: 0.03,
    columnDiameter: 0.06,
    cameraWidth: 0.16,
    cameraHeight: 0.16,
    cameraDepth: 0.3,
    lensDiameter: 0.11,
    lensLength: 0.18,
    handleLength: 0.35,
    panTravel: 180,
    tiltDown: 45,
    tiltUp: 60,
    focusTravel: 135,
    mass: 7,
  },
} as const satisfies Readonly<
  Record<AutoMovieArchetypeProductionGear.Kind, Readonly<Partial<Record<AutoMovieArchetypeProductionGear.Dimension, number>>>>
>;

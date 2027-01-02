import { CAMERA_STAND_LAYOUT } from "./CAMERA_STAND_LAYOUT";
import type { AutoMovieArchetypeCameraStand } from "../../../../templates/props/AutoMovieArchetypeCameraStand";

export const CAMERA_STAND_REFERENCE = {
  tripod: CAMERA_STAND_LAYOUT,
  ringLightStand: {
    ...CAMERA_STAND_LAYOUT,
    ringDiameter: 0.32,
    ringThickness: 0.035,
    mass: 1.6,
  },
} as const satisfies Readonly<
  Record<AutoMovieArchetypeCameraStand.Kind, Readonly<Partial<Record<AutoMovieArchetypeCameraStand.Dimension, number>>>>
>;

import { kindsOf } from "../authored-measures/kindsOf";
import type { AutoMovieArchetypeCameraStand } from "../../../../templates/props/AutoMovieArchetypeCameraStand";

export const CAMERA_STAND_CHOICES = {
  kind: kindsOf<AutoMovieArchetypeCameraStand.Kind>({
    tripod: true,
    ringLightStand: true,
  }),
} as const;

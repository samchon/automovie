import { kindsOf } from "../authored-measures/kindsOf";
import type { AutoMovieArchetypeProductionGear } from "../../../../templates/props/AutoMovieArchetypeProductionGear";

export const PRODUCTION_GEAR_CHOICES = {
  kind: kindsOf<AutoMovieArchetypeProductionGear.Kind>({
    clapperboard: true,
    boomPole: true,
    tripodCameraRig: true,
  }),
} as const;

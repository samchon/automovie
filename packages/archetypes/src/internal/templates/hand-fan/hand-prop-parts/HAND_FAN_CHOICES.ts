import { kindsOf } from "../authored-measures/kindsOf";
import type { AutoMovieArchetypeHandFan } from "../../../../templates/props/AutoMovieArchetypeHandFan";

export const HAND_FAN_CHOICES = {
  kind: kindsOf<AutoMovieArchetypeHandFan.Kind>({
    folding: true,
    paddle: true,
  }),
} as const;

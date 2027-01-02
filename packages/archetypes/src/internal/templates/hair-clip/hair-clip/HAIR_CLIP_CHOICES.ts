import { kindsOf } from "../authored-measures/kindsOf";
import type { AutoMovieArchetypeHairClip } from "../../../../templates/props/AutoMovieArchetypeHairClip";

export const HAIR_CLIP_CHOICES = {
  kind: kindsOf<AutoMovieArchetypeHairClip.Kind>({
    clawClip: true,
    bobbyPin: true,
    headband: true,
  }),
} as const;

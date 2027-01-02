import { kindsOf } from "../authored-measures/kindsOf";
import type { AutoMovieArchetypeSpectacles } from "../../../../templates/props/AutoMovieArchetypeSpectacles";

export const SPECTACLES_CHOICES = {
  style: kindsOf<AutoMovieArchetypeSpectacles.Style>({
    eyeglasses: true,
    sunglasses: true,
    reading: true,
  }),
} as const;

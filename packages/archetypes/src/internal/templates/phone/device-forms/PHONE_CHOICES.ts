import { kindsOf } from "../authored-measures/kindsOf";
import type { AutoMovieArchetypePhone } from "../../../../templates/props/AutoMovieArchetypePhone";
import { PHONE_MODELS } from "../handheld-electronics/PHONE_MODELS";

export const PHONE_CHOICES = { model: kindsOf<AutoMovieArchetypePhone.Model>(PHONE_MODELS) } as const;

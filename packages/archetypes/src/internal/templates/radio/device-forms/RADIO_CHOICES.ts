import { kindsOf } from "../authored-measures/kindsOf";
import type { AutoMovieArchetypeRadio } from "../../../../templates/props/AutoMovieArchetypeRadio";
import { RADIO_MODELS } from "../handheld-electronics/RADIO_MODELS";

export const RADIO_CHOICES = { model: kindsOf<AutoMovieArchetypeRadio.Model>(RADIO_MODELS) } as const;

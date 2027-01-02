import { kindsOf } from "../authored-measures/kindsOf";
import type { AutoMovieArchetypeTablet } from "../../../../templates/props/AutoMovieArchetypeTablet";
import { TABLET_MODELS } from "../handheld-electronics/TABLET_MODELS";

export const TABLET_CHOICES = { model: kindsOf<AutoMovieArchetypeTablet.Model>(TABLET_MODELS) } as const;

import { kindsOf } from "../authored-measures/kindsOf";
import type { AutoMovieArchetypeLaptop } from "../../../../templates/props/AutoMovieArchetypeLaptop";
import { LAPTOP_MODELS } from "../handheld-electronics/LAPTOP_MODELS";

export const LAPTOP_CHOICES = { model: kindsOf<AutoMovieArchetypeLaptop.Model>(LAPTOP_MODELS) } as const;

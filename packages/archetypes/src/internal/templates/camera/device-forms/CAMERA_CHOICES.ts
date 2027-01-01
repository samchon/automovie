import { kindsOf } from "../authored-measures/kindsOf";
import type { AutoMovieArchetypeCamera } from "../../../../templates/props/AutoMovieArchetypeCamera";
import { CAMERA_MODELS } from "../handheld-electronics/CAMERA_MODELS";

export const CAMERA_CHOICES = { model: kindsOf<AutoMovieArchetypeCamera.Model>(CAMERA_MODELS) } as const;

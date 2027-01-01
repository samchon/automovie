import { kindsOf } from "../authored-measures/kindsOf";
import type { AutoMovieArchetypeHandcuffs } from "../../../../templates/props/AutoMovieArchetypeHandcuffs";
import { HANDCUFFS_MODELS } from "../wearable-geometry/HANDCUFFS_MODELS";

export const HANDCUFFS_CHOICES = {
  model: kindsOf<AutoMovieArchetypeHandcuffs.Model>(HANDCUFFS_MODELS),
} as const;

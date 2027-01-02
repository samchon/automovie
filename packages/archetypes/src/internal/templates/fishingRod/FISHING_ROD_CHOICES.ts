import { FISHING_ROD_MODELS } from "./FISHING_ROD_MODELS";
import type { AutoMovieArchetypeFishingRod } from "../../../templates/props/tool/AutoMovieArchetypeFishingRod";

export const FISHING_ROD_CHOICES = { model: Object.keys(FISHING_ROD_MODELS) as AutoMovieArchetypeFishingRod.Model[] } as const;

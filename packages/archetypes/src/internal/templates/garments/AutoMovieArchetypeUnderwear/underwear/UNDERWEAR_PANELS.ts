import { declareBoxerBriefs } from "./declareBoxerBriefs";
import { declareBra } from "./declareBra";
import { declareBriefs } from "./declareBriefs";

export const UNDERWEAR_PANELS = {
  bra: declareBra,
  briefs: declareBriefs,
  boxerBriefs: declareBoxerBriefs,
} as const;

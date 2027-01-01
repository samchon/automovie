import { kindsOf } from "../authored-measures/kindsOf";
import type { StationeryDrawModel } from "../handheld-accessories/StationeryDrawModel";
import { STATIONERY_DRAW_MODELS } from "../handheld-accessories/STATIONERY_DRAW_MODELS";

export const CLIPBOARD_CHOICES = {
  model: kindsOf<StationeryDrawModel>(STATIONERY_DRAW_MODELS.clipboard),
} as const;

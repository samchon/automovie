import type { STATIONERY_DRAW_MODELS } from "./STATIONERY_DRAW_MODELS";

/**
 * The read model names each kind selects from in `MODELS`, `never` for a kind
 * without read models.
 */
export interface IStationeryDrawKindModels {
  book: never;
  paper: never;
  pen: never;
  clipboard: keyof typeof STATIONERY_DRAW_MODELS.clipboard;
  map: never;
}

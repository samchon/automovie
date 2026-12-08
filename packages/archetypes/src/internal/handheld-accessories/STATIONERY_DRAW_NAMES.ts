import type { StationeryDrawKind } from "./StationeryDrawKind";

/**
 * The readable name of each kind.
 */
export const STATIONERY_DRAW_NAMES: Readonly<Record<StationeryDrawKind, string>> = {
  book: "book",
  paper: "sheet of paper",
  pen: "pen",
  clipboard: "clipboard",
  map: "folded map",
};

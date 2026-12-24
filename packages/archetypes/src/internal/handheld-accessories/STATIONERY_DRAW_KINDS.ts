import { kindsOf } from "../authored-measures/kindsOf";
import type { StationeryDrawKind } from "./StationeryDrawKind";

/** The kinds of stationery, in the order in which they are listed. */
export const STATIONERY_DRAW_KINDS: readonly StationeryDrawKind[] = kindsOf<StationeryDrawKind>(
  {
    book: true,
    paper: true,
    pen: true,
    clipboard: true,
    map: true,
  },
);

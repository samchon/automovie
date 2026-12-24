import { kindsOf } from "../authored-measures/kindsOf";
import type { StationeryDrawKind } from "./StationeryDrawKind";

/** Saved selectors used by the stationery gallery and replay entry. */
export const STATIONERY_DRAW_KINDS: readonly StationeryDrawKind[] = kindsOf<StationeryDrawKind>(
  {
    book: true,
    paper: true,
    pen: true,
    clipboard: true,
    map: true,
  },
);

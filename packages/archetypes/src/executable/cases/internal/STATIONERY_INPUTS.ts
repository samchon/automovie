import { AutoMovieArchetypeBook } from "../../../models/props/household/AutoMovieArchetypeBook";

/** Authored examples. The clipboard selects a whole catalogue entry. */
export const STATIONERY_INPUTS = {
  book: { kind: "book", ...AutoMovieArchetypeBook.REFERENCE },
  pen: { kind: "pen", length: 0.147, thickness: 0.009, mass: 0.007 },
  paper: { kind: "paper", width: 0.21, length: 0.297, thickness: 0.0001, mass: 0.00499 },
  map: { kind: "map", thickness: 0.007, mass: 0.089 },
  clipboard: { kind: "clipboard" },
} as const;

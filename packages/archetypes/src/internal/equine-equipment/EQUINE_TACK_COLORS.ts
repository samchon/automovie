import type { AutoMovieArchetypeEquine } from "../../models/animals/equine/AutoMovieArchetypeEquine";

/** Authored colors of tack, which its author may replace. */
export const EQUINE_TACK_COLORS: Readonly<
  Record<AutoMovieArchetypeEquine.Colored, string>
> = {
  saddle: "#4a3324",
  sideSaddle: "#3a2a20",
  pillion: "#5b4030",
  surcingle: "#2f3a4a",
  vaultingPad: "#d8d2c4",
  reins: "#4a3324",
  lead: "#d8d2c4",
  mane: "#2b1d14",
  harness: "#1f1a17",
  pack: "#6b5d45",
  metal: "#b9bcc0",
};

import type { AutoMovieArchetypeClipboard } from "../../models/props/equipment/AutoMovieArchetypeClipboard";
import type { AutoMovieArchetypePaper } from "../../models/props/equipment/AutoMovieArchetypePaper";
import type { AutoMovieArchetypePen } from "../../models/props/equipment/AutoMovieArchetypePen";
import type { AutoMovieArchetypeBook } from "../../models/props/household/AutoMovieArchetypeBook";

/** Saved selectors retain each named producer's required inputs. */
export type IStationeryDrawParams =
  | ({ kind: "paper" } & Omit<AutoMovieArchetypePaper.ISheetParams, "format">)
  | ({ kind: "map" } & Omit<AutoMovieArchetypePaper.IFoldedMapParams, "format">)
  | ({ kind: "pen" } & AutoMovieArchetypePen.IParams)
  | ({ kind: "book" } & AutoMovieArchetypeBook.IParams)
  | ({ kind: "clipboard" } & AutoMovieArchetypeClipboard.IParams);

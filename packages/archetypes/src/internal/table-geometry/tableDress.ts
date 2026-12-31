import type { AutoMovieArchetypeTable } from "../../models/furniture/AutoMovieArchetypeTable";
import type { IDetailForm } from "../detail-forms/IDetailForm";
import { JOINERY_DRESSES } from "../detail-forms/JOINERY_DRESSES";
import { carcass } from "../detail-forms/carcass";

/** The tables that stand on steel tubes. */
const TUBES: ReadonlySet<AutoMovieArchetypeTable.Kind | undefined> = new Set([
  "desk",
  "pupilDesk",
]);

/**
 * What each part of a table shows in high detail: a top with a rolled edge, turned legs or
 * steel tubes on glides, and panelled cabinets on a foot that stands back.
 *
 * @param kind The table's name, absent for one of its author's own parts.
 */
export const tableDress = (
  kind?: AutoMovieArchetypeTable.Kind,
): readonly IDetailForm.Row[] => [
  [/^top$/, JOINERY_DRESSES.top],
  [/^leg-/, TUBES.has(kind) ? JOINERY_DRESSES.tubeLeg : JOINERY_DRESSES.turnedLeg],
  [/^pedestal-/, carcass(1)],
  [/^base$/, carcass(4)],
];

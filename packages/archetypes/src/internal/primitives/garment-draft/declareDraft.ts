import type {
  IAutoMovieCompilerLocation,
  IAutoMovieGarmentDeclaration,
} from "@automovie/interface";

import type { AutoMovieArchetypeGarmentDraft } from "../../../primitives/garment/AutoMovieArchetypeGarmentDraft";
import { normalizeGroup } from "./normalizeGroup";

/** flatMap copies the entries into a fresh output for each field. */
const EMPTY: readonly never[] = [];

/** Concatenate authored contributions in order without evaluating their values. */
export function declareDraft(
  location: IAutoMovieCompilerLocation | undefined,
  { id, name = id, density, fabric, spacing, parts, ...tail }: AutoMovieArchetypeGarmentDraft.IParams,
): IAutoMovieGarmentDeclaration {
  const all: AutoMovieArchetypeGarmentDraft.IPart[] = [...parts, tail];
  const groups = all.flatMap((part) => part.groups?.map(normalizeGroup) ?? EMPTY);
  return {
    type: "garment",
    location,
    id,
    name,
    density,
    fabric,
    spacing,
    ...(groups.length === 0 ? {} : { groups }),
    figures: all.flatMap((part) => part.figures ?? EMPTY),
    unknowns: all.flatMap((part) => part.unknowns ?? EMPTY),
    solve: all.flatMap((part) => part.solve ?? EMPTY),
    pieces: all.flatMap((part) => part.pieces ?? EMPTY),
    seams: all.flatMap((part) => part.seams ?? EMPTY),
    overlays: all.flatMap((part) => part.overlays ?? EMPTY),
    folds: all.flatMap((part) => part.folds ?? EMPTY),
    closures: all.flatMap((part) => part.closures ?? EMPTY),
    finishes: all.flatMap((part) => part.finishes ?? EMPTY),
    passages: all.flatMap((part) => part.passages ?? EMPTY),
    holds: all.flatMap((part) => part.holds ?? EMPTY),
    sites: all.flatMap((part) => part.sites ?? EMPTY),
    solids: all.flatMap((part) => part.solids ?? EMPTY),
    limits: all.flatMap((part) => part.limits ?? EMPTY),
  };
}

import type {
  IAutoMovieCompilerLocation,
  IAutoMovieGarmentDeclaration,
} from "@automovie/interface";

import type { AutoMovieArchetypeGarmentDraft } from "../../../primitives/garment/AutoMovieArchetypeGarmentDraft";
import { normalizeGroup } from "./normalizeGroup";

/** Concatenate authored contributions in order without evaluating their values. */
export function declareDraft(
  location: IAutoMovieCompilerLocation | undefined,
  { id, name = id, density, fabric, spacing, parts, ...tail }: AutoMovieArchetypeGarmentDraft.IParams,
): IAutoMovieGarmentDeclaration {
  const all: AutoMovieArchetypeGarmentDraft.IPart[] = [...parts, tail];
  const groups = all.flatMap((part) => part.groups?.map(normalizeGroup) ?? []);
  return {
    type: "garment",
    location,
    id,
    name,
    density,
    fabric,
    spacing,
    ...(groups.length === 0 ? {} : { groups }),
    figures: all.flatMap((part) => part.figures ?? []),
    unknowns: all.flatMap((part) => part.unknowns ?? []),
    solve: all.flatMap((part) => part.solve ?? []),
    pieces: all.flatMap((part) => part.pieces ?? []),
    seams: all.flatMap((part) => part.seams ?? []),
    overlays: all.flatMap((part) => part.overlays ?? []),
    folds: all.flatMap((part) => part.folds ?? []),
    closures: all.flatMap((part) => part.closures ?? []),
    finishes: all.flatMap((part) => part.finishes ?? []),
    passages: all.flatMap((part) => part.passages ?? []),
    holds: all.flatMap((part) => part.holds ?? []),
    sites: all.flatMap((part) => part.sites ?? []),
    solids: all.flatMap((part) => part.solids ?? []),
    limits: all.flatMap((part) => part.limits ?? []),
  };
}

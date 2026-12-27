import type {
  IAutoMovieGarmentDeclaration as D,
  IAutoMovieCompilerLocation,
} from "@automovie/interface";

import type { AutoMovieArchetypeGarment as G } from "../../models/garment/AutoMovieArchetypeGarment";
import { scopeBlock } from "./scopeBlock";

/** Concatenate each field independently. Keep even a part without panels. */
export function assembleGarment(
  location: IAutoMovieCompilerLocation | undefined,
  { id, name = id, density, fabric, spacing, parts, ...tail }: G.IParams,
): D {
  const all: G.IPart[] = parts.map((part) =>
    "part" in part ? scopeBlock(part) : part,
  );
  all.push(tail);
  return {
    type: "garment",
    location,
    id,
    name,
    density,
    fabric,
    spacing,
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

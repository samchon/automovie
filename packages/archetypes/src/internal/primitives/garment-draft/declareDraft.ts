import type {
  IAutoMovieCompilerLocation,
  IAutoMovieGarmentDeclaration,
} from "@automovie/interface";

import type { AutoMovieArchetypeGarmentDraft } from "../../../primitives/garment/AutoMovieArchetypeGarmentDraft";
import { normalizeGroup } from "./normalizeGroup";

type Contributions = Required<Omit<AutoMovieArchetypeGarmentDraft.IPart, "ports" | "groups">>;

/** Copy present entries in order, skipping sparse slots without spreading large arrays. */
function append<T>(out: T[], rows: readonly T[] | undefined): void;
function append(out: unknown[], rows: unknown): void {
  if (rows === undefined || rows === null) return;
  // Preserve malformed contributions as flatMap did, for the compiler to diagnose.
  if (!Array.isArray(rows)) {
    out.push(rows);
    return;
  }
  for (let i = 0, length = rows.length; i < length; ++i)
    if (i in rows) out.push(rows[i]!);
}

/** Concatenate authored contributions in order without evaluating their values. */
export function declareDraft(
  location: IAutoMovieCompilerLocation | undefined,
  { id, name = id, density, fabric, spacing, parts, ...tail }: AutoMovieArchetypeGarmentDraft.IParams,
): IAutoMovieGarmentDeclaration {
  const groups: IAutoMovieGarmentDeclaration.IGroup[] = [];
  const rows: { [K in keyof Contributions]: Contributions[K][number][] } = {
    figures: [],
    unknowns: [],
    solve: [],
    pieces: [],
    seams: [],
    overlays: [],
    folds: [],
    closures: [],
    finishes: [],
    passages: [],
    holds: [],
    sites: [],
    solids: [],
    limits: [],
  };
  const addGroup = (group: IAutoMovieGarmentDeclaration.IGroup): void => {
    groups.push(normalizeGroup(group));
  };
  const add = (part: AutoMovieArchetypeGarmentDraft.IPart): void => {
    part.groups?.forEach(addGroup);
    append(rows.figures, part.figures);
    append(rows.unknowns, part.unknowns);
    append(rows.solve, part.solve);
    append(rows.pieces, part.pieces);
    append(rows.seams, part.seams);
    append(rows.overlays, part.overlays);
    append(rows.folds, part.folds);
    append(rows.closures, part.closures);
    append(rows.finishes, part.finishes);
    append(rows.passages, part.passages);
    append(rows.holds, part.holds);
    append(rows.sites, part.sites);
    append(rows.solids, part.solids);
    append(rows.limits, part.limits);
  };
  for (const part of parts) add(part);
  add(tail);
  return {
    type: "garment",
    location,
    id,
    name,
    density,
    fabric,
    spacing,
    ...(groups.length === 0 ? {} : { groups }),
    ...rows,
  };
}

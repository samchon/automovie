import type {
  IAutoMovieGarmentDeclaration,
  IAutoMovieCompilerLocation,
} from "@automovie/interface";

import { AutoMovieArchetypeGarment } from "../../models/garment/AutoMovieArchetypeGarment";
import { garmentGroupBodies } from "./garmentGroupBodies";

/** Concatenate each field independently. Keep even a part without panels. */
export function assembleGarment(
  location: IAutoMovieCompilerLocation | undefined,
  { id, name = id, density, fabric, spacing, parts, ...tail }: AutoMovieArchetypeGarment.IParams,
): IAutoMovieGarmentDeclaration {
  const all: AutoMovieArchetypeGarment.IPart[] = parts.map((part) =>
    "part" in part ? AutoMovieArchetypeGarment.block(part) : part,
  );
  all.push(tail);
  // Port keys are public within one block. A sibling can expose the same keys.
  const stitch = ({ ports, groups, ...body }: IAutoMovieGarmentDeclaration.IGroupBody): IAutoMovieGarmentDeclaration.IGroupBody =>
    groups ? { ...body, groups: groups.map(group) } : body;
  const group = (entry: IAutoMovieGarmentDeclaration.IGroup): IAutoMovieGarmentDeclaration.IGroup => ({
    ...entry,
    ...Object.fromEntries(garmentGroupBodies(entry).map(([key, body]) => [key, body && stitch(body)])),
    sections: entry.sections?.map(({ count, each }) => ({ count, each: each.map(stitch) })),
    cycle: entry.cycle?.map(stitch),
  });
  const groups = all.flatMap((part) => part.groups?.map(group) ?? []);
  return {
    type: "garment",
    location,
    id,
    name,
    density,
    fabric,
    spacing,
    ...(groups.length && { groups }),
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

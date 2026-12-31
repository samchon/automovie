import type {
  IAutoMovieCompilerLocation,
  IAutoMovieGarmentDeclaration,
} from "@automovie/interface";

import { AutoMovieArchetypeGarmentDraft } from "../../../primitives/garment/AutoMovieArchetypeGarmentDraft";

/** One primitive contribution used by garment primitive unit suites. */
export type GarmentPartForTest = AutoMovieArchetypeGarmentDraft.IPart;

/** Assemble primitive contributions through the public draft for cut checks. */
export function draftGarmentForTest(
  id: string,
  density: number | null,
  parts: readonly GarmentPartForTest[],
  extra: {
    readonly name?: string;
    readonly location?: IAutoMovieCompilerLocation;
    readonly fabric?: IAutoMovieGarmentDeclaration["fabric"];
    readonly spacing?: number;
  } = {},
): IAutoMovieGarmentDeclaration {
  const { name = id, location, fabric, spacing } = extra;
  return AutoMovieArchetypeGarmentDraft.draft(location, {
    id,
    name,
    density,
    ...(fabric === undefined ? {} : { fabric }),
    ...(spacing === undefined ? {} : { spacing }),
    parts,
  });
}

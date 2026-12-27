import type {
  IAutoMoviePart,
  IAutoMoviePartAssembly,
  IAutoMoviePartCopy,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../models/core/AutoMovieArchetypePart";

type PartInput =
  | IAutoMoviePart
  | IAutoMoviePartUse
  | {
      readonly part: IAutoMoviePart | IAutoMoviePartUse;
      readonly copies: readonly IAutoMoviePartCopy[];
    };

function normalizePartInput(entry: PartInput): IAutoMoviePartUse {
  if ("type" in entry) return AutoMovieArchetypePart.use(entry);
  if ("type" in entry.part) {
    return { ...entry, part: entry.part };
  }
  return entry.copies !== undefined
    ? AutoMovieArchetypePart.repeat(entry.part, entry.copies)
    : entry.part;
}

/**
 * Declare a general multi-part articulated assembly normalizing direct parts, uses and repeated copies.
 */
export function declareArticulatedPart(params: {
  readonly base: string;
  readonly parts: Readonly<Record<string, PartInput>>;
  readonly joins: IAutoMoviePartAssembly["joins"];
  readonly ports?: IAutoMoviePartAssembly["ports"];
  readonly controls?: IAutoMoviePartAssembly["controls"];
  readonly sites?: IAutoMoviePartAssembly["sites"];
  readonly boundaries?: IAutoMoviePartAssembly["boundaries"];
  readonly seams?: IAutoMoviePartAssembly["seams"];
  readonly bands?: IAutoMoviePartAssembly["bands"];
  readonly guides?: IAutoMoviePartAssembly["guides"];
  readonly rig?: IAutoMoviePartAssembly["rig"];
  readonly outputs?: IAutoMoviePartAssembly["outputs"];
  readonly totalKg?: number;
}): IAutoMoviePartAssembly {
  const uses: Record<string, IAutoMoviePartUse> = {};
  for (const [key, entry] of Object.entries(params.parts)) {
    uses[key] = normalizePartInput(entry);
  }
  return AutoMovieArchetypePart.assemble({
    base: params.base,
    uses,
    joins: params.joins,
    ...(params.ports !== undefined ? { ports: params.ports } : {}),
    ...(params.controls !== undefined ? { controls: params.controls } : {}),
    ...(params.sites !== undefined ? { sites: params.sites } : {}),
    ...(params.boundaries !== undefined ? { boundaries: params.boundaries } : {}),
    ...(params.seams !== undefined ? { seams: params.seams } : {}),
    ...(params.bands !== undefined ? { bands: params.bands } : {}),
    ...(params.guides !== undefined ? { guides: params.guides } : {}),
    ...(params.rig !== undefined ? { rig: params.rig } : {}),
    ...(params.outputs !== undefined ? { outputs: params.outputs } : {}),
    ...(params.totalKg !== undefined ? { totalKg: params.totalKg } : {}),
  });
}

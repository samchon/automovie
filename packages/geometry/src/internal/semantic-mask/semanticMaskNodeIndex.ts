import {
  IAutoMovieSemanticMask,
  IAutoMovieSemanticMaskEntry,
} from "@automovie/interface";

export function semanticMaskNodeIndex(
  mask: IAutoMovieSemanticMask,
): Map<string, IAutoMovieSemanticMaskEntry> {
  const index: Map<string, IAutoMovieSemanticMaskEntry> = new Map<
    string,
    IAutoMovieSemanticMaskEntry
  >();
  for (const entry of mask.entries)
    for (const node of entry.nodes) index.set(node, entry);
  return index;
}

import type { IAutoMovieEvidenceCitation } from "../../narrative/IAutoMovieEvidenceCitation";
import { prefixFiles } from "../selection/prefixFiles";
import type { IStory } from "./IStory";
import type { IStoryLayer } from "./IStoryLayer";
import { findLayer } from "./findLayer";

/** Patterns of the files a citation covers, from the production's folder. */
export function selectCitedFiles(
  story: IStory,
  citation: IAutoMovieEvidenceCitation,
): string[] {
  const layer: IStoryLayer = findLayer(story, citation.layer);
  return prefixFiles(layer.root, [
    ...layer.files,
    ...(citation.except ?? []).map((file: string): string => `!${file}`),
  ]);
}

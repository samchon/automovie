import type { IAutoMovieEvidenceCitation } from "../../narrative/IAutoMovieEvidenceCitation";
import { hasSelectedFile } from "../selection/hasSelectedFile";
import type { IStory } from "./IStory";
import { selectCitedFiles } from "./selectCitedFiles";

/**
 * Tell whether a citation can be checked now.
 *
 * The checker refuses a reference that selects no file. A layer that may be
 * left out with a reason is not yet owed while it is empty, whereas a layer of
 * which nothing may be dropped is reported as missing.
 */
export function isCitable(
  story: IStory,
  citation: IAutoMovieEvidenceCitation,
): boolean {
  if (citation.exclusion === false) return true;
  const patterns = selectCitedFiles(story, citation);
  const key = JSON.stringify(patterns);
  const known = story.presence.get(key);
  if (known !== undefined) return known;
  const found = hasSelectedFile(story.location, patterns, story.readDirectory);
  story.presence.set(key, found);
  return found;
}

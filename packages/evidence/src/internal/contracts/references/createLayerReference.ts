import type { IEvidenceMarkdownReference } from "@wrtnlabs/evidence";

import type { IAutoMovieEvidenceCitation } from "../../../narrative/IAutoMovieEvidenceCitation";
import { BODY_ROOT } from "../../manuscript/BODY_ROOT";
import type { IStory } from "../../manuscript/IStory";
import { selectCitedFiles } from "../../manuscript/selectCitedFiles";

/**
 * Select the units of a layer that something else must cite.
 *
 * With `exclusion: false` a dropped unit fails the build, while one unit may
 * still be cited by several hosts and one host may cite several. `single`
 * instead binds hosts and units one to one.
 *
 * Detached answers name sections from `docs/body` and files from the
 * production's folder. The checker offers every annotation of a claim's files
 * to every reference of the claim, so under one shared root a file's address
 * would also reach the section reference as an aggregate target and be refused
 * there. Two roots keep each annotation with the reference it answers.
 *
 * @param rooted Whether the citing documents are detached answers.
 */
export function createLayerReference(
  story: IStory,
  citation: IAutoMovieEvidenceCitation,
  rooted: boolean,
): IEvidenceMarkdownReference {
  const symbol: "file" | "h2" = citation.units ?? "h2";
  const exclusion: boolean = citation.exclusion ?? true;
  const files: string[] = selectCitedFiles(story, citation);
  return {
    type: "markdown",
    ...(rooted
      ? symbol === "file"
        ? { root: ".", files }
        : {
            root: BODY_ROOT,
            files: files.map((file: string): string =>
              file.replace(`${BODY_ROOT}/`, ""),
            ),
          }
      : { files }),
    symbol,
    ...(exclusion ? {} : { noEvidenceExclude: true }),
    ...(citation.single
      ? { uniqueEvidence: true, singleEvidencePerSymbol: true }
      : {}),
  };
}

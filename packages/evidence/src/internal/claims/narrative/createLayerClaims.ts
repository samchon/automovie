import type {
  IEvidenceClaim,
  IEvidenceMarkdownReference,
} from "@wrtnlabs/evidence";

import type { IAutoMovieEvidenceLayer } from "../../../narrative/IAutoMovieEvidenceLayer";
import { createDutyReference } from "../../contracts/references/createDutyReference";
import { createLanguageReferences } from "../../contracts/references/createLanguageReferences";
import { createLayerReference } from "../../contracts/references/createLayerReference";
import type { IStory } from "../../manuscript/IStory";
import type { IStoryDuty } from "../../manuscript/IStoryDuty";
import type { IStoryLayer } from "../../manuscript/IStoryLayer";
import { isCitable } from "../../manuscript/isCitable";
import { locateLayer } from "../../manuscript/locateLayer";

/**
 * Creates the claims that bind one authored layer to its checklists and to the
 * layers it cites.
 *
 * Unit H2s answer only questions each can establish from its own body. The
 * population obligation claims own every whole-layer comparison at file level.
 *
 * A relation that permits no exclusion joins the claim of its host kind, files
 * or H2s. A relation that permits one, or accepts any heading as its host, is
 * a claim of its own, disabled while the cited layer is empty.
 */
export function createLayerClaims(
  story: IStory,
  layer: IStoryLayer,
): IEvidenceClaim[] {
  const disabled: boolean = layer.stage !== "evidence";
  const effectiveHosts = (
    citation: IAutoMovieEvidenceLayer.ICitation,
  ): "file" | "h2" | undefined =>
    citation.hosts ?? (citation.single === true ? "file" : undefined);
  const joined = (citation: IAutoMovieEvidenceLayer.ICitation): boolean =>
    effectiveHosts(citation) !== undefined && citation.exclusion === false;
  function parents(symbol: "file" | "h2"): IEvidenceMarkdownReference[] {
    return layer.cites
      .filter(
        (citation) => joined(citation) && effectiveHosts(citation) === symbol,
      )
      .map((citation) => createLayerReference(story, citation, story.detached));
  }
  function duties(family: IStoryDuty["family"]): IEvidenceMarkdownReference[] {
    return layer.duties
      .filter((duty: IStoryDuty): boolean => duty.family === family)
      .map((duty: IStoryDuty) => createDutyReference(story, duty))
      .filter((reference) => reference !== undefined);
  }

  const inherits: boolean = layer.cites.length > 0;
  return [
    ...(inherits
      ? [
          {
            name: `${layer.name} unit files account for the layers they inherit`,
            type: "markdown",
            ...locateLayer(story, layer, layer.files),
            symbol: "file",
            disabled,
            reference: parents("file"),
          } satisfies IEvidenceClaim,
        ]
      : []),
    {
      name: `${layer.name} H2 units answer their principle checklists${inherits ? ", and account for the layers they inherit" : ""}`,
      type: "markdown",
      // Indexes and invalid paths must enter the same snapshot as the units.
      ...locateLayer(story, layer, layer.hosts),
      symbol: "h2",
      disabled,
      reference: [
        ...duties("principles"),
        ...createLanguageReferences(story.location, layer, "principles"),
        ...duties("upstream"),
        ...parents("h2"),
      ],
    },
    ...layer.cites
      .filter((citation) => !joined(citation))
      .map((citation): IEvidenceClaim => {
        const hosts: "file" | "h2" | undefined = effectiveHosts(citation);
        return {
          name:
            hosts === undefined
              ? `${citation.layer} cited by ${layer.name}`
              : `${layer.name} ${hosts === "h2" ? "H2" : "file"} consumers cite their ${citation.layer} dependencies`,
          type: "markdown",
          ...locateLayer(story, layer, layer.files),
          ...(hosts === undefined ? {} : { symbol: hosts }),
          disabled: disabled || !isCitable(story, citation),
          reference: createLayerReference(story, citation, story.detached),
        };
      }),
  ];
}

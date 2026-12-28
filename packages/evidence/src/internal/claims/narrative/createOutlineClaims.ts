import type { IEvidenceClaim } from "@wrtnlabs/evidence";
import fs from "node:fs";
import path from "node:path";

import { hasStoryContract } from "../../contracts/hasStoryContract";
import { createSharedReference } from "../../contracts/references/createSharedReference";
import type { IStory } from "../../manuscript/IStory";
import type { IStoryLayer } from "../../manuscript/IStoryLayer";
import { locateLayer } from "../../manuscript/locateLayer";
import { validateLayerOutline } from "../../manuscript/validateLayerOutline";

/**
 * Selects a layer outline's own respondents and the file-to-entry bijection.
 *
 * The two installed outline contracts opt a production into this topology. An
 * installation without them keeps its optional, stage-free part coverage. The
 * part principles and the arrangement obligations follow the outline's stage,
 * which defaults to the layer's, and the file-to-entry claim follows the
 * layer's stage. Activating either stage validates the outline.
 *
 * Three claims answer three different questions, so none reads another's
 * population. Each outline part H2 answers every part principle for itself, the
 * outline file answers each arrangement obligation once, and every file of the
 * layer cites exactly one outline entry, so a missing, duplicated or invented
 * file fails the build. The layer's own claims never read the outline, and the
 * outline never answers a principle of the layer.
 */
export function createOutlineClaims(
  story: IStory,
  layer: IStoryLayer,
): IEvidenceClaim[] {
  const outline: string | undefined = layer.outline;
  if (outline === undefined) return [];
  const principle: boolean = hasStoryContract(story, "principles/index.md");
  if (principle !== hasStoryContract(story, "obligations/index.md"))
    throw new Error(
      `The ${layer.name} outline contracts must be installed as a pair: principles/index.md and obligations/index.md.`,
    );
  if (!principle)
    return fs.existsSync(path.join(story.location, layer.root, outline))
      ? [
          {
            name: `each ${layer.name} file belongs to exactly one part of the outline`,
            type: "markdown",
            ...locateLayer(story, layer, layer.files),
            symbol: "file",
            reference: {
              type: "markdown",
              ...locateLayer(story, layer, [outline]),
              symbol: "h2",
              singleEvidencePerSymbol: true,
              noEvidenceExclude: true,
            },
          },
        ]
      : [];

  const disabled: boolean = layer.stage !== "evidence";
  const outlineDisabled: boolean =
    (layer.outlineStage ?? layer.stage) !== "evidence";
  if (!disabled || !outlineDisabled)
    validateLayerOutline(story.location, layer, outline, story.readDirectory);
  return [
    {
      name: `${layer.name} outline parts answer their own principle checklist`,
      type: "markdown",
      ...locateLayer(story, layer, [outline]),
      symbol: "h2",
      disabled: outlineDisabled,
      reference: createSharedReference({
        contracts: story,
        file: "principles/index.md",
        checklist: true,
        exclusion: false,
      }),
    },
    {
      name: `${layer.name} outline answers each arrangement obligation once`,
      type: "markdown",
      ...locateLayer(story, layer, [outline]),
      symbol: "file",
      disabled: outlineDisabled,
      reference: {
        ...createSharedReference({
          contracts: story,
          file: "obligations/index.md",
          checklist: false,
          exclusion: false,
        }),
        uniqueEvidence: true,
      },
    },
    {
      name: `each ${layer.name} file corresponds to exactly one outline entry`,
      type: "markdown",
      ...locateLayer(story, layer, layer.files),
      symbol: "file",
      disabled,
      reference: {
        type: "markdown",
        ...locateLayer(story, layer, [outline]),
        symbol: "h3",
        singleEvidencePerSymbol: true,
        uniqueEvidence: true,
        noEvidenceExclude: true,
      },
    },
  ];
}

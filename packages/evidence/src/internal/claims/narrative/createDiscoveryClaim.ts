import type {
  IEvidenceClaim,
  IEvidenceMarkdownReference,
} from "@wrtnlabs/evidence";

import { createContractRoot } from "../../contracts/createContractRoot";
import { createDutyReference } from "../../contracts/references/createDutyReference";
import { createLocalContractReference } from "../../contracts/references/createLocalContractReference";
import type { IStory } from "../../manuscript/IStory";
import type { IStoryDuty } from "../../manuscript/IStoryDuty";
import type { IStoryLayer } from "../../manuscript/IStoryLayer";

/**
 * Creates the open-world discovery claim for one layer.
 *
 * Discovery asks what this work needs that no shared contract states, so the
 * answer is a work-specific contract rather than a passage of the production.
 * Its hosts are the documents under the production's `docs/contracts/work`: a
 * duty that found something is answered by the file that states the adopted
 * rule, and a duty that found nothing is excluded on
 * `work/discovery/results.md`, naming the risks examined and the shared owners
 * that already cover them.
 *
 * Putting these on authored units instead would ask a settings owner or a
 * narrative unit to testify about the contract rather than about the work,
 * which is how an adopted rule ends up recorded in screenplay and never
 * enforced.
 *
 * `evidenceExcludeCarriers` gathers negatives on one discovery carrier rather
 * than leaving them wherever a contract file happens to sit. An exclusion is
 * the one acknowledgement that discharges a duty with nothing built, so reading
 * every one a work declared has to be possible in a single file; scattered
 * through the contracts it means reading the contracts to find out what was
 * skipped.
 *
 * Every layer's claim shares those hosts, and a citation resolves only to a
 * contract some active claim selects. A finished layer turned back to
 * `disabled` would therefore leave its recorded findings unresolvable for the
 * layers still running. The claim stays active while its layer or any later
 * layer of the route is in `evidence`: the route closes its layers in order, so
 * an earlier layer's findings are written and stay checked, while a layer not
 * yet reached owes none.
 */
export function createDiscoveryClaim(
  story: IStory,
  layer: IStoryLayer,
): IEvidenceClaim {
  const language: IEvidenceMarkdownReference | undefined =
    createLocalContractReference({
      location: story.location,
      scope: "language",
      file: "discovery/questions.md",
      checklist: false,
      exclusion: true,
    });
  return {
    name: `the ${layer.name} work-specific contract accounts for its open-world discovery duties`,
    type: "markdown",
    root: createContractRoot(story, "work"),
    files: ["work/**/*.md"],
    evidenceExcludeCarriers: ["work/discovery/results.md"],
    symbol: "file",
    disabled: story.layers
      .slice(story.layers.indexOf(layer))
      .every((later: IStoryLayer): boolean => later.stage !== "evidence"),
    reference: [
      ...layer.duties
        .filter((duty: IStoryDuty): boolean => duty.family === "discovery")
        .map((duty: IStoryDuty) => createDutyReference(story, duty))
        .filter((reference) => reference !== undefined),
      ...(language === undefined ? [] : [language]),
    ],
  };
}

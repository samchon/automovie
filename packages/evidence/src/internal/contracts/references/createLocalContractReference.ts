import type { IEvidenceMarkdownReference } from "@wrtnlabs/evidence";
import path from "node:path";

import type { IStory } from "../../manuscript/IStory";

/**
 * Creates a reference only when the production's own contract file exists.
 *
 * Language and work contracts are adopted by the production, so they always
 * resolve under its own `docs/contracts`, even when a workspace keeps the
 * shared contracts elsewhere. The root stops above the family folder, so the
 * family owning the item stays in the citation address a host writes.
 */
export function createLocalContractReference(
  props: ICreateLocalContractReferenceProps,
): IEvidenceMarkdownReference | undefined {
  const tree = props.story.contractTree("local");
  if (!props.story.hasContract(path.join(tree.directory, props.scope, props.file)))
    return undefined;
  return {
    type: "markdown",
    root: tree.root,
    files: [`${props.scope}/${props.file}`],
    symbol: "h2",
    ...(props.checklist ? { checklist: true } : {}),
    ...(props.exclusion ? {} : { noEvidenceExclude: true }),
  };
}

interface ICreateLocalContractReferenceProps {
  story: IStory;
  scope: "language" | "work";
  file: string;
  checklist: boolean;
  exclusion: boolean;
}

import fs from "node:fs";

import { createContractRoot } from "../contracts/createContractRoot";
import type { IStory } from "./IStory";

/** Keep layer names and the discovery boundary with this configuration only. */
export function indexStory(
  story: Omit<IStory, "indices" | "lastEvidence" | "presence" | "hasContract" | "contractTree">,
): IStory {
  const indices = new Map<string, number>();
  let lastEvidence = -1;
  for (const [index, layer] of story.layers.entries()) {
    indices.set(layer.name, index);
    if (layer.stage === "evidence") lastEvidence = index;
  }
  const contracts = new Map<string, boolean>();
  let local: ReturnType<typeof createContractRoot> | undefined;
  let shared: ReturnType<typeof createContractRoot> | undefined;
  return {
    ...story, indices, lastEvidence, presence: new Map(),
    contractTree(scope) {
      if (scope === "local") return (local ??= createContractRoot(story, scope));
      return (shared ??= createContractRoot(story, scope));
    },
    hasContract(file) {
      let found = contracts.get(file);
      if (found === undefined) {
        found = fs.existsSync(file);
        contracts.set(file, found);
      }
      return found;
    },
  };
}

import type { IStory } from "./IStory";

/** Keep layer names and the discovery boundary with this configuration only. */
export function indexStory(
  story: Omit<IStory, "indices" | "lastEvidence" | "presence">,
): IStory {
  const indices = new Map<string, number>();
  let lastEvidence = -1;
  for (const [index, layer] of story.layers.entries()) {
    indices.set(layer.name, index);
    if (layer.stage === "evidence") lastEvidence = index;
  }
  return { ...story, indices, lastEvidence, presence: new Map() };
}

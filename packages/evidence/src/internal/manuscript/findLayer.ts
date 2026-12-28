import type { IStory } from "./IStory";
import type { IStoryLayer } from "./IStoryLayer";

/**
 * Find a layer by the name a citation gives.
 *
 * @throws When the story authors no such layer.
 */
export function findLayer(story: IStory, name: string): IStoryLayer {
  const index = story.indices.get(name);
  if (index === undefined)
    throw new Error(
      `No story layer is named ${JSON.stringify(name)}. The layers are: ${story.layers.map((candidate: IStoryLayer): string => candidate.name).join(", ")}.`,
    );
  return story.layers[index]!;
}

import type { IStory } from "./IStory";
import type { IStoryLayer } from "./IStoryLayer";

/**
 * Find a layer by the name a citation gives.
 *
 * @throws When the story authors no such layer.
 */
export function findLayer(story: IStory, name: string): IStoryLayer {
  const layer: IStoryLayer | undefined = story.layers.find(
    (candidate: IStoryLayer): boolean => candidate.name === name,
  );
  if (layer === undefined)
    throw new Error(
      `No story layer is named ${JSON.stringify(name)}. The layers are: ${story.layers.map((candidate: IStoryLayer): string => candidate.name).join(", ")}.`,
    );
  return layer;
}

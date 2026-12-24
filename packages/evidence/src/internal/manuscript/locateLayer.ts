import { prefixFiles } from "../selection/prefixFiles";
import { BODY_ROOT } from "./BODY_ROOT";
import type { IStory } from "./IStory";
import type { IStoryLayer } from "./IStoryLayer";

/**
 * Address files of a layer as a claim's hosts.
 *
 * Detached answers name their owners from `docs/body`, so their claims start
 * there. Answers inside the authored files start at the production's folder.
 */
export function locateLayer(
  story: IStory,
  layer: IStoryLayer,
  files: readonly string[],
): ILayerLocation {
  return story.detached
    ? {
        root: BODY_ROOT,
        files: prefixFiles(layer.root.slice(BODY_ROOT.length + 1), files),
      }
    : { files: prefixFiles(layer.root, files) };
}

interface ILayerLocation {
  root?: string;
  files: string[];
}

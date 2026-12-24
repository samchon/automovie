import type { IAutoMovieClip } from "../core/IAutoMovieClip";
import type { IAutoMovieNode } from "../core/IAutoMovieNode";

/**
 * The core node graph and clips one parsed glTF/GLB document maps to.
 *
 * Ids are positional: node `node_{i}` is the document's `i`-th node, clip
 * `clip_{i}` its `i`-th animation, and mesh, camera and skin references are the
 * decimal index in its root list. Ids are stable for one document revision but
 * do not survive a re-export that reorders the lists.
 *
 * `AutoMovieIngestDocument.ingestDocument` reads around a part that breaks the format
 * and names it beside this result. Every record is new, so the caller may change it.
 */
export interface IAutoMovieIngestResult {
  /**
   * Every glTF node in document order as a core node whose `parent` names the
   * node listing it as a child, or `null` for a root.
   */
  nodes: IAutoMovieNode[];

  /**
   * One non-looping clip per glTF animation in document order, its tracks in
   * channel order and its duration the latest keyframe time in seconds. A channel
   * that cannot be read is left out.
   */
  clips: IAutoMovieClip[];
}

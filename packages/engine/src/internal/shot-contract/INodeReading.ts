import type { IAutoMovieSceneNode } from "@automovie/interface";

/**
 * One compiled scene node as the subject reader resolves it: its motion id,
 * clip start offset and the indices of its object-motion transform channels.
 */
export interface INodeReading {
  node: IAutoMovieSceneNode;
  motion: string | null;
  startOffset: number | undefined;
  translation: number;
  rotation: number;
  scale: number;
}

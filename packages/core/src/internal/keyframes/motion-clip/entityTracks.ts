import { IAutoMovieTrack } from "@automovie/interface";

import type { ITransformKeys } from "./ITransformKeys";

/** Build a node's linear translation and rotation tracks from its keys. */
export function entityTracks(
  keys: ITransformKeys,
  times: readonly number[],
): IAutoMovieTrack[] {
  return [
    {
      channel: { kind: "node", node: keys.node, path: "translation" },
      interpolation: "linear",
      times: [...times],
      values: keys.positions,
    },
    {
      channel: { kind: "node", node: keys.node, path: "rotation" },
      interpolation: "linear",
      times: [...times],
      values: keys.rotations,
    },
  ];
}

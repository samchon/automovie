import { IAutoMovieTrack } from "@automovie/interface";
import type { ITransformKeys } from "./ITransformKeys";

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

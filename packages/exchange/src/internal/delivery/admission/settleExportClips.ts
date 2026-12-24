import type {
  IAutoMovieExportError,
  IAutoMovieExportSource,
} from "@automovie/interface";

import { isGltfNodePath } from "../gltf/isGltfNodePath";
import { exportError } from "./exportError";
import { indexExportRecords } from "./indexExportRecords";

/**
 * Index the evaluators of a generation. One without a usable duration is left out,
 * and a cubic channel that the file cannot hold as a cubic is sampled.
 */
export function settleExportClips(
  records: readonly IAutoMovieExportSource.IClip[],
  errors: IAutoMovieExportError[],
  clips: Map<string, IAutoMovieExportSource.IClip>,
): void {
  indexExportRecords(
    records,
    (clip: IAutoMovieExportSource.IClip): string => clip.id,
    "source.clips",
    errors,
    clips,
  );
  for (const [id, clip] of clips) {
    const usable: boolean = clip.duration >= 0 && clip.duration < Infinity;
    if (!usable) {
      errors.push(
        exportError(
          "interval",
          "source.clips",
          id,
          "A nonnegative finite duration",
          "The clip has no usable length. The delivery goes without it.",
          "State the length of the evaluator in seconds.",
        ),
      );
      clips.delete(id);
      continue;
    }
    if (!clip.channels?.some(cannotStayCubic)) continue;
    clips.set(id, {
      ...clip,
      channels: clip.channels.map(
        (
          channel: IAutoMovieExportSource.IChannel,
        ): IAutoMovieExportSource.IChannel => {
          if (!cannotStayCubic(channel)) return channel;
          errors.push(
            exportError(
              "binding",
              "source.clips",
              JSON.stringify([id, ...channel.source, channel.path]),
              "A cubic channel of a node with its rates",
              channel.derivative
                ? "The file has no cubic form for this property. The channel is sampled."
                : "The channel states no rates. It is sampled.",
              "Supply the derivative, or declare the channel as sampled.",
            ),
          );
          return { ...channel, interpolation: "sampled" };
        },
      ),
    });
  }
}

function cannotStayCubic(channel: IAutoMovieExportSource.IChannel): boolean {
  return channel.interpolation === "CUBICSPLINE" &&
    (!channel.derivative || !isGltfNodePath(channel.path));
}

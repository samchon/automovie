import { AutoMovieGeometryMatrix4 } from "@automovie/geometry";
import type {
  IAutoMovieExportError,
  IAutoMovieExportOptions,
  IAutoMovieExportSource,
} from "@automovie/interface";

import { ANIMATION_OUTPUTS } from "../../gltf/animation/ANIMATION_OUTPUTS";
import { exportError } from "../admission/exportError";
import type { IGltfAsset } from "./IGltfAsset";
import type { IGltfNode } from "./IGltfNode";
import type { IGltfOptics } from "./IGltfOptics";
import type { IGltfPathIndex } from "./IGltfPathIndex";
import type { IGltfTrack } from "./IGltfTrack";
import { getGltfPath } from "./getGltfPath";
import { isGltfNodePath } from "./isGltfNodePath";
import { resolveGltfOptics } from "./resolveGltfOptics";

/**
 * Resolve the channels of the current clip. One that the file has no place for is told
 * and left out. The film compiler tells a clip without channels and checks the times.
 */
export function resolveGltfTracks(
  asset: IGltfAsset,
  clip: IAutoMovieExportSource.IClip,
  frames: IGltfPathIndex<number>,
  surfaces: IGltfPathIndex<number>,
  target: IAutoMovieExportOptions["target"],
  snapshot: boolean,
  errors: IAutoMovieExportError[],
): IGltfTrack[] {
  const tracks: IGltfTrack[] = [];
  if (!clip.channels?.length || !clip.sample) return tracks;
  const written: Map<number, Set<string>> = new Map();
  for (const [slot, channel] of clip.channels.entries()) {
    const result: IAutoMovieExportError | IGltfTrack = resolve(slot, channel);
    if ("domain" in result) errors.push(result);
    else tracks.push(result);
  }
  return tracks;

  function resolve(
    slot: number,
    channel: IAutoMovieExportSource.IChannel,
  ): IAutoMovieExportError | IGltfTrack {
    const path: IAutoMovieExportSource.IChannel["path"] = channel.path;
    const index: number | undefined = path === "weights"
      ? getGltfPath(surfaces, channel.source)
      : (getGltfPath(frames, channel.source) ??
          getGltfPath(surfaces, channel.source));
    if (index === undefined)
      return invalid(channel, "No written node or mesh has this address.");
    const movable: readonly string[] | undefined = asset.movable.get(index);
    if (movable && !movable.includes(path))
      return exportError("binding", JSON.stringify(channel.source), path, `One of ${movable.join(", ")}`,
        "A rigid joint has no scale of its own, because it would also stretch its descendants. The channel is left out.",
        "Address the scale-only stretch node of the weighted joint.");
    let paths: Set<string> | undefined = written.get(index);
    if (paths === undefined) {
      paths = new Set();
      written.set(index, paths);
    } else if (paths.has(path))
      return invalid(channel, "An earlier channel moves the same property.");
    const node: IGltfNode = asset.nodes[index]!;
    if (!isGltfNodePath(path)) {
      const optics: IGltfOptics | undefined = resolveGltfOptics(
        asset,
        node,
        path,
        target.spotPenumbra,
      );
      if (!optics)
        return invalid(channel, "The written camera or light has no such property.");
      if (!snapshot && !target.extensions.includes("KHR_animation_pointer"))
        return exportError("loss", JSON.stringify(channel.source), path, "KHR_animation_pointer support",
          "Core glTF cannot animate optical properties. The channel is left out.",
          "Select a compatible recipient or a snapshot.");
      paths.add(path);
      return {
        channel,
        slot,
        node: index,
        optics,
        outputs: optics.outputs,
        width: optics.width,
        metric: optics.metric,
      };
    }
    const width: number = path === "weights"
      ? node.mesh === undefined
        ? 0
        : (asset.meshes[node.mesh]![0]!.targets?.length ?? 0)
      : path === "rotation"
        ? 4
        : 3;
    if (!width)
      return invalid(channel, "The written mesh has no morph target.");
    if (node.skin !== undefined && path !== "weights")
      return invalid(channel, "The joints of its skin place this surface, and glTF ignores the node's own transform.");
    paths.add(path);
    if (path !== "weights" && node.matrix) {
      const { position, rotation, scale } = AutoMovieGeometryMatrix4.decompose(
        Array.from(node.matrix),
      );
      node.translation = [position.x, position.y, position.z];
      node.rotation = [rotation.x, rotation.y, rotation.z, rotation.w];
      node.scale = [scale.x, scale.y, scale.z];
      delete node.matrix;
    }
    return {
      channel,
      slot,
      node: index,
      outputs: [
        {
          address: `/nodes/${index}/${path}`,
          type: ANIMATION_OUTPUTS[path].type,
        },
      ],
      width,
      metric: path === "translation"
        ? "position-m"
        : path === "rotation"
          ? "angle-rad"
          : path === "weights"
            ? "weight"
            : "scale",
    };
  }

  function invalid(
    channel: IAutoMovieExportSource.IChannel,
    reason: string,
  ): IAutoMovieExportError {
    return exportError(
      "binding",
      "clips",
      JSON.stringify([clip.id, ...channel.source, channel.path]),
      "One prepared local channel per selected property",
      `${reason} The channel is left out.`,
      "Bind the selected hierarchy to its complete composed evaluator.",
    );
  }
}

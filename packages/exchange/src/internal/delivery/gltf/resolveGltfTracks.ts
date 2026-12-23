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

/** Resolve only the current clip, rejecting duplicate bindings before sampling. */
export function resolveGltfTracks(
  asset: IGltfAsset,
  clip: IAutoMovieExportSource.IClip,
  frames: IGltfPathIndex<number>,
  surfaces: IGltfPathIndex<number>,
  target: IAutoMovieExportOptions["target"],
  snapshot: boolean,
  start: number,
  end: number,
  errors: IAutoMovieExportError[],
  plan: (track: IGltfTrack) => void,
): IGltfTrack[] {
  const tracks: IGltfTrack[] = [];
  if (!clip.channels?.length || !clip.sample) {
    errors.push(invalid(clip.id));
    return tracks;
  }
  const written: Map<number, Set<string>> = new Map();
  for (const [slot, channel] of clip.channels.entries()) {
    const result: IAutoMovieExportError | IGltfTrack = resolve(slot, channel);
    if ("domain" in result) errors.push(result);
    else {
      plan(result);
      tracks.push(result);
    }
  }
  return tracks;

  function resolve(
    slot: number,
    channel: IAutoMovieExportSource.IChannel,
  ): IAutoMovieExportError | IGltfTrack {
    const path: IAutoMovieExportSource.IChannel["path"] = channel.path;
    // @todo The film compiler's `planDelivery` measures no cubic rotation, which glTF
    //   divides by its length after the polynomial. Once it does, this test asks for
    //   the derivative alone. A producer gives such a curve as `sampled` until then.
    if (
      channel.interpolation === "CUBICSPLINE" &&
      (!channel.derivative ||
      path === "rotation")
    )
      return invalid(JSON.stringify(channel.source));
    const index: number | undefined = path === "weights"
      ? getGltfPath(surfaces, channel.source)
      : (getGltfPath(frames, channel.source) ??
          getGltfPath(surfaces, channel.source));
    if (index === undefined) return invalid(JSON.stringify(channel.source));
    const movable: readonly string[] | undefined = asset.movable.get(index);
    if (movable && !movable.includes(path))
      return exportError("binding", JSON.stringify(channel.source), path, `One of ${movable.join(", ")}`,
        "A rigid joint has no scale of its own, because it would also stretch its descendants.",
        "Address the scale-only stretch node of the weighted joint.");
    let paths: Set<string> | undefined = written.get(index);
    if (paths === undefined) {
      paths = new Set();
      written.set(index, paths);
    } else if (paths.has(path)) {
      return invalid(JSON.stringify(channel.source));
    }
    paths.add(path);
    const node: IGltfNode = asset.nodes[index]!;
    let last: number = -1;
    let packed: number = 0;
    for (const time of channel.times) {
      if (time < 0 || time <= last || time > clip.duration)
        return invalid(JSON.stringify(channel.source));
      last = time;
      if (time > start && time < end) {
        const next: number = Math.fround(time - start);
        // Detect binary32 conversion overflow or collapse of local key times.
        if (next <= packed || next === Infinity)
          return exportError("interval", "clips", time, "Strictly increasing FLOAT times",
            "Two local keys collapse after conversion.", "Split the interval or move the authored key.");
        packed = next;
      }
    }
    if (!isGltfNodePath(path)) {
      const optics: IGltfOptics | undefined = resolveGltfOptics(
        asset,
        node,
        path,
        target.spotPenumbra,
      );
      if (!optics || channel.interpolation === "CUBICSPLINE")
        return invalid(JSON.stringify(channel.source));
      if (!snapshot) {
        if (!target.extensions.includes("KHR_animation_pointer"))
          return exportError("loss", JSON.stringify(channel.source), path, "KHR_animation_pointer support",
            "Core glTF cannot animate optical properties.", "Select a compatible recipient or a snapshot.");
        asset.required.add("KHR_animation_pointer");
      }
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
    if (!width || (node.skin !== undefined &&
      path !== "weights"))
      return invalid(JSON.stringify(channel.source));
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

  function invalid(id: string): IAutoMovieExportError {
    return exportError(
      "binding",
      "clips",
      id,
      "One prepared local channel per selected property",
      "A sample provider, node, morph target, ordered cut list or unique channel is missing.",
      "Bind the selected hierarchy to its complete composed evaluator.",
    );
  }
}

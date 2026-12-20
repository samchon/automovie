import type {
  IAutoMovieExportClips,
  IAutoMovieExportError,
  IAutoMovieExportOutcome,
  IAutoMovieExportRequest,
  IAutoMovieExportSource,
  IAutoMovieFilmDeliveryPlan,
} from "@automovie/interface";

import { exportError } from "../admission/exportError";
import type { IGltfAnimation } from "./IGltfAnimation";
import type { IGltfAsset } from "./IGltfAsset";
import type { IGltfChannelTarget } from "./IGltfChannelTarget";
import type { IGltfEvaluation } from "./IGltfEvaluation";
import type { IGltfReduction } from "./IGltfReduction";
import type { IGltfTrack } from "./IGltfTrack";
import { appendGltfAnimationStream } from "./appendGltfAnimationStream";
import { isGltfNodePath } from "./isGltfNodePath";
import { prepareGltfReductionProbe } from "./prepareGltfReductionProbe";
import { resolveGltfTracks } from "./resolveGltfTracks";

/** Bind a held pose or named local animations to the same prepared hierarchy. */
export function prepareGltfAnimation(
  asset: IGltfAsset,
  request: IAutoMovieExportRequest,
  bindings: ReadonlyMap<string, IAutoMovieExportSource.IClip>,
  outcomes: IAutoMovieExportOutcome[],
  studies: readonly IGltfReduction[],
  errors: IAutoMovieExportError[],
  pending: IGltfEvaluation,
): void {
  if (request.type === "production" || request.evaluation.type === "rest")
    return;
  const frames: Map<string, number> = new Map();
  const surfaces: Map<string, number> = new Map();
  for (const outcome of outcomes) {
    const pointer: string | undefined = outcome.destination?.pointer;
    if (!pointer?.startsWith("/nodes/")) continue;
    const index: number = Number(pointer.slice(7));
    const target: Map<string, number> = outcome.feature === "geometry"
      ? surfaces
      : frames;
    target.set(JSON.stringify(outcome.source), index);
  }
  const evaluation: typeof request.evaluation = request.evaluation;
  const clips: readonly IAutoMovieExportClips.IClip[] = evaluation.type === "clips"
    ? evaluation.clips
    : [
        {
          id: evaluation.clip,
          start: evaluation.seconds,
          end: evaluation.seconds,
        },
      ];
  const file: string = `scene.${request.target.format}`;
  for (const span of clips) {
    const binding: IAutoMovieExportSource.IClip = bindings.get(span.id)!;
    const snapshot: boolean = evaluation.type === "snapshot";
    const name: string = span.name ?? span.id;
    const entryId: string = pending.origin ?? name;
    const targets: IAutoMovieFilmDeliveryPlan.IBinding[] = [];
    const tracks: IGltfTrack[] = resolveGltfTracks(
      asset, binding, frames, surfaces, request.target, snapshot, errors,
      (track: IGltfTrack): void => {
        const property = track.channel.path;
        const path: string[] = [entryId, ...track.channel.source, property];
        if (snapshot || track.channel.interpolation === "sampled")
          pending.bakes.push(["clip", name, ...track.channel.source, property]);
        if (isGltfNodePath(property))
          targets.push({ type: "node", entryId, path, node: track.node, property });
        else {
          const address: string = track.optics!.pointer;
          if (!address.startsWith("/")) throw new Error("Invalid optical destination.");
          targets.push({ type: "pointer", entryId, path, pointer: `/${address.slice(1)}` });
        }
      },
    );
    pending.targets.push({ name, snapshot, bindings: targets });
    if (errors.length) continue;
    pending.clips.push((plan: IAutoMovieFilmDeliveryPlan): IAutoMovieExportError | null => {
      const slot: number = plan.segments.findIndex((segment) => segment.entryId === entryId);
      const segment = plan.segments[slot]!;
      const reservation = plan.reservations[slot]!;
      if (studies.length) {
        const probe = prepareGltfReductionProbe(asset, studies, tracks);
        for (const point of segment.probes) {
          const captured = reservation.capture(point);
          if (!captured.success) return invalid(captured.errors[0]!.reason);
          probe(captured.value.map((row) => Array.from(row)),
            ["clip", name, "second", String(point.second), point.side ?? "at"]);
        }
      }
      const animation: IGltfAnimation = { name, channels: [], samplers: [] };
      const inputs: Map<string, number> = new Map();
      const channels = plan.expected.channels.filter((channel) => channel.entryId === entryId);
      let index: number = 0;
      for (const track of tracks) {
        const first = channels[index++]!;
        const rows = track.optics?.inner ? [first, channels[index++]!] : [first];
        if (!first || rows.some((row) => !row || row.values.some((tuple) =>
          tuple.length !== (track.optics?.inner ? 1 : track.width) * (row.interpolation === "CUBICSPLINE" ? 3 : 1))))
          return invalid("The planned channel width does not match its destination.");
        const pointer: string = snapshot
          ? track.optics?.pointer ?? `/nodes/${track.node}/${track.channel.path}`
          : `/animations/${asset.animations.length}/channels/${animation.channels.length}`;
        if (snapshot) {
          const value: number[] = rows.flatMap((row) => row.values[0]!);
          if (isGltfNodePath(track.channel.path)) asset.nodes[track.node]![track.channel.path] = value;
          else track.optics!.apply(value);
        } else for (const channel of rows) {
          const times = Float32Array.from(channel.times);
          const signature: string = times.join(",");
          let input: number | undefined = inputs.get(signature);
          if (input === undefined) {
            input = appendGltfAnimationStream(asset.buffer, times, "SCALAR", true);
            inputs.set(signature, input);
          }
          const target: IGltfChannelTarget = channel.type === "node"
            ? { node: channel.node, path: channel.property }
            : { path: "pointer", extensions: { KHR_animation_pointer: { pointer: channel.pointer } } };
          const shape = target.path === "rotation" ? "VEC4" :
            target.path === "translation" || target.path === "scale" || track.channel.path === "color"
              ? "VEC3" : "SCALAR";
          const output: number = appendGltfAnimationStream(asset.buffer,
            Float32Array.from(channel.values.flat()), shape, false);
          if (input < 0 || output < 0)
            return exportError("capacity", "output", name, "Enough room for the planned animation",
              "Animation exceeds the byte budget.", "Narrow the selection.");
          animation.channels.push({ sampler: animation.samplers.length, target });
          animation.samplers.push({ input, output, interpolation: channel.interpolation });
        }
        const source: string[] = ["clip", name, ...track.channel.source, track.channel.path];
        const qualified: string[] = pending.editorial ? ["shot", entryId, ...source] : source;
        const projected = plan.outcomes.filter((item) => item.source.length === qualified.length &&
          item.source.every((part, i) => part === qualified[i]));
        if (!projected.some((item) => item.feature === "animation"))
          return invalid("The compiler supplied no measurement for " + JSON.stringify(qualified));
        for (const item of projected)
          outcomes.push({ ...item, source, destination: { file, pointer } });
      }
      if (!snapshot) asset.animations.push(animation);
      return null;
    });
  }

  function invalid(reason: string): IAutoMovieExportError {
    return exportError("binding", "clips", null, "A measured channel in destination order",
      reason, "Prepare the same retained generation and bindings again.");
  }
}

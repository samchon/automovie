import type {
  IAutoMovieExportClips,
  IAutoMovieExportError,
  IAutoMovieExportOutcome,
  IAutoMovieExportRequest,
  IAutoMovieExportSource,
} from "@automovie/interface";

import { exportError } from "../admission/exportError";
import type { IGltfAnimation } from "./IGltfAnimation";
import type { IGltfAsset } from "./IGltfAsset";
import type { IGltfChannelTarget } from "./IGltfChannelTarget";
import type { IGltfClipTargets } from "./IGltfClipTargets";
import type { IGltfEvaluation } from "./IGltfEvaluation";
import type { IGltfOutput } from "./IGltfOutput";
import type { IGltfPathIndex } from "./IGltfPathIndex";
import type { IGltfTrack } from "./IGltfTrack";
import { appendGltfAnimationStream } from "./appendGltfAnimationStream";
import { getGltfPath } from "./getGltfPath";
import { isGltfNodePath } from "./isGltfNodePath";
import { resolveGltfTracks } from "./resolveGltfTracks";
import { setGltfPath } from "./setGltfPath";

/** Bind a held pose or named local animations to the same prepared hierarchy. */
export function prepareGltfAnimation(
  asset: IGltfAsset,
  request: IAutoMovieExportRequest,
  bindings: ReadonlyMap<string, IAutoMovieExportSource.IClip>,
  outcomes: IAutoMovieExportOutcome[],
  errors: IAutoMovieExportError[],
  pending: IGltfEvaluation,
): void {
  if (request.type === "production" || request.evaluation.type === "rest")
    return;
  const frames: IGltfPathIndex<number> = { children: new Map() };
  const surfaces: IGltfPathIndex<number> = { children: new Map() };
  for (const outcome of outcomes) {
    const pointer: string | undefined = outcome.destination?.pointer;
    if (!pointer?.startsWith("/nodes/")) continue;
    const index: number = Number(pointer.slice(7));
    const target: IGltfPathIndex<number> = outcome.feature === "geometry"
      ? surfaces
      : frames;
    setGltfPath(target, outcome.source, index);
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
    const targets: IGltfClipTargets["tracks"] = [];
    const tracks: IGltfTrack[] = resolveGltfTracks(
      asset, binding, frames, surfaces, request.target, snapshot, span.start, span.end, errors,
      (track: IGltfTrack): void => {
        const property = track.channel.path;
        if (!snapshot && track.channel.interpolation === "sampled" &&
          !request.budgets.some((budget) => budget.feature === "animation" &&
            budget.metric === track.metric && budget.coverage === "sampled")) {
          errors.push(exportError("loss", "animation", track.metric, "A sampled animation budget",
            "The sampled channel has no matching budget.", "Provide the channel's sampled error budget."));
          return;
        }
        const path: string[] = [entryId, ...track.channel.source, property];
        if (snapshot || track.channel.interpolation === "sampled")
          pending.bakes.push(["clip", name, ...track.channel.source, property]);
        const { outputs } = track;
        targets.push({
          outputs,
          // The film compiler plans the other outputs of a coupled value itself.
          binding: isGltfNodePath(property)
            ? { type: "node", entryId, path, node: track.node, property }
            : { type: "pointer", entryId, path, pointer: outputs[0]!.address },
        });
      },
    );
    pending.targets.push({ name, snapshot, tracks: targets });
    if (errors.length) continue;
    // A node that the first clip opens hidden is hidden in the file at rest as well.
    const switches: IGltfTrack[] = snapshot || span !== clips[0]
      ? []
      : tracks.filter(({ channel }): boolean => channel.path === "scale" && channel.interpolation === "STEP");
    if (switches.length)
      pending.defaults.push((): void => {
        const rows = binding.sample!(span.start, "at");
        // The film compiler reads the same instant again and reports what is wrong with it.
        if ("domain" in rows) return;
        for (const { slot, node } of switches) {
          const scale: ArrayLike<number> | undefined = rows[slot];
          if (scale && Array.from(scale).every((value: number): boolean => value === 0))
            asset.nodes[node]!.scale = [0, 0, 0];
        }
      });
    pending.clips.push((plan): IAutoMovieExportError | null => {
      const animation: IGltfAnimation = { name, channels: [], samplers: [] };
      const inputs: Map<number, { times: Float32Array; accessor: number }[]> =
        new Map();
      const channels = plan.channels.get(entryId) ?? [];
      let index: number = 0;
      for (const track of tracks) {
        const planned = channels.slice(index, index + track.outputs.length);
        index += track.outputs.length;
        const width: number = track.width / track.outputs.length;
        if (
          planned.length !== track.outputs.length ||
          planned.some((row): boolean =>
            row.values.some(
              (tuple: readonly number[]): boolean =>
                tuple.length !==
                width * (row.interpolation === "CUBICSPLINE" ? 3 : 1),
            ),
          )
        )
          return invalid("The planned channel width does not match its destination.");
        const pointer: string = snapshot
          ? track.outputs[0]!.address
          : `/animations/${asset.animations.length}/channels/${animation.channels.length}`;
        if (snapshot) {
          const value: number[] = planned.flatMap((row): readonly number[] => row.values[0]!);
          if (isGltfNodePath(track.channel.path)) asset.nodes[track.node]![track.channel.path] = value;
          else track.optics!.apply(value);
        } else for (const [row, channel] of planned.entries()) {
          const timeCount: number = channel.times.length;
          const times: Float32Array = new Float32Array(timeCount);
          for (let k: number = 0; k < timeCount; ++k) times[k] = channel.times[k]!;
          const hash: number = hashFloat32Times(times);
          const bucket: { times: Float32Array; accessor: number }[] | undefined =
            inputs.get(hash);
          let input: number | undefined;
          if (bucket !== undefined) {
            for (let b: number = 0; b < bucket.length; ++b) {
              const candidate: { times: Float32Array; accessor: number } =
                bucket[b]!;
              if (sameFloat32Times(candidate.times, times)) {
                input = candidate.accessor;
                break;
              }
            }
          }
          if (input === undefined) {
            input = appendGltfAnimationStream(asset.buffer, times, "SCALAR", true);
            if (bucket !== undefined) bucket.push({ times, accessor: input });
            else inputs.set(hash, [{ times, accessor: input }]);
          }
          const target: IGltfChannelTarget = channel.type === "node"
            ? { node: channel.node, path: channel.property }
            : { path: "pointer", extensions: { KHR_animation_pointer: { pointer: channel.pointer } } };
          const shape: IGltfOutput["type"] = track.outputs[row]!.type;
          const valueRows: readonly (readonly number[])[] = channel.values;
          const rowCount: number = valueRows.length;
          const rowWidth: number = rowCount > 0 ? valueRows[0]!.length : 0;
          const flatValues: Float32Array = new Float32Array(rowCount * rowWidth);
          for (let r: number = 0, dst: number = 0; r < rowCount; ++r) {
            const tuple: readonly number[] = valueRows[r]!;
            for (let c: number = 0; c < rowWidth; ++c)
              flatValues[dst++] = tuple[c]!;
          }
          const output: number = appendGltfAnimationStream(
            asset.buffer,
            flatValues,
            shape,
            false,
          );
          if (input < 0 || output < 0)
            return exportError("capacity", "output", name, "Enough room for the planned animation",
              "Animation exceeds the byte budget.", "Narrow the selection.");
          animation.channels.push({ sampler: animation.samplers.length, target });
          animation.samplers.push({ input, output, interpolation: channel.interpolation });
        }
        const source: string[] = ["clip", name, ...track.channel.source, track.channel.path];
        const qualified: string[] = pending.editorial ? ["shot", entryId, ...source] : source;
        const projected = getGltfPath(plan.outcomes, qualified);
        if (!projected?.some((item) => item.feature === "animation"))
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

function hashFloat32Times(times: Float32Array): number {
  const words: Uint32Array = new Uint32Array(
    times.buffer,
    times.byteOffset,
    times.length,
  );
  let hash: number = (2166136261 ^ times.length) >>> 0;
  for (let i: number = 0; i < words.length; ++i) {
    const word: number = times[i] === 0 ? 0 : words[i]!;
    hash = Math.imul(hash ^ word, 16777619) >>> 0;
  }
  return hash;
}

function sameFloat32Times(a: Float32Array, b: Float32Array): boolean {
  if (a.length !== b.length) return false;
  for (let i: number = 0; i < a.length; ++i) if (a[i] !== b[i]) return false;
  return true;
}

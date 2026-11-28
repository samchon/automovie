import type {
  IAutoMovieBoundProfile,
  IAutoMovieChannelLimit,
  IAutoMovieClampOutcome,
  IAutoMovieClip,
  IAutoMovieDriver,
  IAutoMovieNode,
  IAutoMovieResolveInput,
  IAutoMovieResolveOutput,
  IAutoMovieResolveViolation,
  IAutoMovieSampledChannel,
  IAutoMovieTransform,
} from "@automovie/interface";

import { applyChannelLimit } from "./applyChannelLimit";
import { bindProfile } from "./bindProfile";
import { channelKey } from "./channelKey";
import { childrenIndex } from "./childrenIndex";
import { composeScene } from "./composeScene";
import { resolveDrivers } from "./resolveDrivers";
import { resolveWorldDrivers } from "./resolveWorldDrivers";
import { sampleClip } from "./sampleClip";
import { sampleClipSequence } from "./sampleClipSequence";

/*
 * Resolve a numerical frame by sampling, profile binding, value driving,
 * ordered clamping, matrix composition and world driving. Results are a
 * function of the inputs alone, and a later failure is not rollback of earlier
 * world effects.
 */
export function resolveFrame(
  input: IAutoMovieResolveInput,
): IAutoMovieResolveOutput {
  const sampled: Map<string, IAutoMovieSampledChannel> =
    input.clip === null
      ? new Map()
      : Array.isArray(input.clip)
        ? sampleClipSequence(input.clip, input.seconds)
        : sampleClip(input.clip as IAutoMovieClip, input.seconds);

  // Bind applied profiles and merge: profile-bound limits/drivers first, the
  // caller's direct inputs after (the caller's word is final: a direct limit
  // clamps last; direct world drivers apply after profile-bound ones).
  const limitEntries: ILimitEntry[] = [];
  const drivers: IAutoMovieDriver[] = [];
  for (const application of input.profiles ?? []) {
    const bound: IAutoMovieBoundProfile = bindProfile(application);
    for (const limit of bound.limits)
      limitEntries.push({ limit, profile: application.profile.id });
    drivers.push(...bound.drivers);
  }
  for (const limit of input.limits) limitEntries.push({ limit, profile: null });
  drivers.push(...(input.drivers ?? []));

  // DRIVE (channel-space): resolve copy/driven into the sampled map; collect the
  // world-space drivers the post-compose pass owns.
  const nodesById: Map<string, IAutoMovieNode> = new Map(
    input.nodes.map((n: IAutoMovieNode): [string, IAutoMovieNode] => [n.id, n]),
  );
  const worldSpaceDrivers: IAutoMovieDriver[] =
    drivers.length > 0 ? resolveDrivers(drivers, sampled, nodesById) : [];
  validateSampledNodeChannels(sampled, nodesById);

  // CONSTRAIN: clamp each sampled channel that carries a limit, in place.
  const violations: IAutoMovieResolveViolation[] = [];
  for (const entry of limitEntries) {
    const key: string = channelKey(entry.limit.channel);
    const hit: IAutoMovieSampledChannel | undefined = sampled.get(key);
    if (hit === undefined) continue;
    const outcome: IAutoMovieClampOutcome = applyChannelLimit(
      hit.value,
      entry.limit,
    );
    hit.value = outcome.value;
    for (const v of outcome.violations)
      violations.push(
        entry.profile === null
          ? { ...v, channel: key }
          : { ...v, channel: key, profile: entry.profile },
      );
  }

  // Fold node-targeting samples into per-node transform overrides + weights.
  const overrides: Map<string, IAutoMovieTransform> = new Map<
    string,
    IAutoMovieTransform
  >();
  const weights: Map<string, number[]> = new Map<string, number[]>();
  for (const node of input.nodes) {
    const t: IAutoMovieSampledChannel | undefined = sampled.get(
      `node:${node.id}:translation`,
    );
    const r: IAutoMovieSampledChannel | undefined = sampled.get(
      `node:${node.id}:rotation`,
    );
    const s: IAutoMovieSampledChannel | undefined = sampled.get(
      `node:${node.id}:scale`,
    );
    if (t !== undefined || r !== undefined || s !== undefined)
      overrides.set(node.id, {
        translation: t ? toVec3(t.value) : node.transform.translation,
        rotation: r ? toQuat(r.value) : node.transform.rotation,
        scale: s ? toVec3(s.value) : node.transform.scale,
      });
    const w: IAutoMovieSampledChannel | undefined = sampled.get(
      `node:${node.id}:weights`,
    );
    if (w !== undefined) weights.set(node.id, w.value);
  }

  // COMPOSE, then the WORLD-SPACE DRIVE pass (aim/parent/analytic + iterative
  // IK) over the composed hierarchy.
  const world: Map<string, number[]> = composeScene(input.nodes, overrides);
  const localById: Map<string, IAutoMovieTransform> = new Map<
    string,
    IAutoMovieTransform
  >();
  for (const node of input.nodes)
    localById.set(node.id, overrides.get(node.id) ?? node.transform);
  const deferredDrivers: IAutoMovieDriver[] = resolveWorldDrivers(
    worldSpaceDrivers,
    world,
    localById,
    childrenIndex(input.nodes),
  );

  return { world, weights, violations, deferredDrivers };
}

/*
 * One limit to apply, tagged with the profile it came from (null = direct).
 */
interface ILimitEntry {
  limit: IAutoMovieChannelLimit;
  profile: string | null;
}

function toVec3(a: number[]): IToVec3Result {
  return { x: a[0]!, y: a[1]!, z: a[2]! };
}

function toQuat(a: number[]): IToQuatResult {
  return {
    x: a[0]!,
    y: a[1]!,
    z: a[2]!,
    w: a[3]!,
  };
}

function validateSampledNodeChannels(
  sampled: Map<string, IAutoMovieSampledChannel>,
  nodesById: Map<string, IAutoMovieNode>,
): void {
  for (const [key, hit] of sampled) {
    if (hit.channel.kind !== "node") continue;
    if (!nodesById.has(hit.channel.node))
      throw new Error(
        `sampled channel "${key}" references missing node "${hit.channel.node}"`,
      );
  }
}

interface IToVec3Result {
  x: number;
  y: number;
  z: number;
}

interface IToQuatResult {
  x: number;
  y: number;
  z: number;
  w: number;
}

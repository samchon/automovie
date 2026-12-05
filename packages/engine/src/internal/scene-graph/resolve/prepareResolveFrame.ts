import {
  IAutoMovieChannelLimit,
  IAutoMovieDriver,
  IAutoMovieNode,
  type IAutoMovieClip,
  type IAutoMovieResolveInput,
  type IAutoMovieResolveOutput,
  type IAutoMovieResolveViolation,
  type IAutoMovieSampledChannel,
  type IAutoMovieValueDriver,
} from "@automovie/interface";
import { applyKeyedChannelLimit } from "../../animation-channels/applyKeyedChannelLimit";
import { indexNodeChildren } from "../indexNodeChildren";
import { prepareSampleClip } from "../../keyframes/clip-playback/prepareSampleClip";
import { prepareSampleClipSequence } from "../../keyframes/clip-playback/prepareSampleClipSequence";
import { bindProfile } from "./bindProfile";
import { channelKey } from "./channelKey";
import { deferPreparation } from "./deferPreparation";
import { orderValueDrivers } from "./orderValueDrivers";
import { prepareApplyCopy } from "./prepareApplyCopy";
import { prepareApplyDriven } from "./prepareApplyDriven";
import { prepareResolveWorldDrivers } from "./prepareResolveWorldDrivers";
import { prepareSceneComposition } from "./prepareSceneComposition";

/** Prepare the scene graph, their clip channels and resolution policy. */
export function prepareResolveFrame(
  input: Omit<IAutoMovieResolveInput, "seconds">,
): (t: number) => IAutoMovieResolveOutput {
  const nodesById = new Map(
    input.nodes.map((node) => [node.id, node] as const),
  );
  const children = indexNodeChildren(input.nodes);
  const readClip = deferPreparation(() =>
    input.clip === null
      ? null
      : Array.isArray(input.clip)
        ? prepareSampleClipSequence(input.clip)
        : prepareSampleClip(input.clip as IAutoMovieClip),
  );

  // Profiles precede direct inputs. Prepare the policy independently so a
  // preparation failure is raised at the same read stage as its old call.
  const readPolicy = deferPreparation(() => {
    const limits: ILimitEntry[] = [];
    const drivers: IAutoMovieDriver[] = [];
    for (const application of input.profiles ?? []) {
      const bound = bindProfile(application);
      for (const limit of bound.limits) limits.push({ limit, profile: application.profile.id });
      drivers.push(...bound.drivers);
    }
    for (const limit of input.limits) limits.push({ limit, profile: null });
    drivers.push(...(input.drivers ?? []));
    const channel: IAutoMovieValueDriver[] = [];
    const world: IAutoMovieDriver[] = [];
    for (const driver of drivers)
      if (driver.type === "copy" || driver.type === "driven") channel.push(driver);
      else world.push(driver);
    return {
      limits: limits.map((entry) => ({
        ...entry,
        key: deferPreparation(() => channelKey(entry.limit.channel)),
      })),
      channel: orderValueDrivers(channel).map((driver) =>
        driver.type === "copy"
          ? prepareApplyCopy(driver, nodesById)
          : prepareApplyDriven(driver),
      ),
      world,
      driveWorld: prepareResolveWorldDrivers(world, children),
    };
  });
  const readComposition = deferPreparation(() =>
    prepareSceneComposition(input.nodes),
  );
  const entries = input.nodes.map((node) => ({
    node,
    translation: `node:${node.id}:translation`,
    rotation: `node:${node.id}:rotation`,
    scale: `node:${node.id}:scale`,
    weights: `node:${node.id}:weights`,
  }));

  return (t): IAutoMovieResolveOutput => {
    const sampled = new Map<string, IAutoMovieSampledChannel>();
    const source = readClip();
    if (source !== null) {
      const values = source.sample(t);
      for (const [place, key] of source.keys.entries()) {
        const channel = values[place];
        if (channel !== undefined) sampled.set(key, channel);
      }
    }

    const policy = readPolicy();
    for (const drive of policy.channel) drive(sampled);
    validateSampledNodeChannels(sampled, nodesById);

    const violations: IAutoMovieResolveViolation[] = [];
    for (const entry of policy.limits) {
      const key = entry.key();
      const hit = sampled.get(key);
      if (hit === undefined) continue;
      const outcome = applyKeyedChannelLimit(hit.value, entry.limit, key);
      hit.value = outcome.value;
      for (const v of outcome.violations)
        violations.push(
          entry.profile === null
            ? { ...v, channel: key }
            : { ...v, channel: key, profile: entry.profile },
        );
    }

    const weights = new Map<string, number[]>();
    const local = entries.map(
      ({ node, translation, rotation, scale, weights: key }) => {
        const t = sampled.get(translation);
        const r = sampled.get(rotation);
        const s = sampled.get(scale);
        const w = sampled.get(key);
        if (w !== undefined) weights.set(node.id, w.value);
        return t === undefined && r === undefined && s === undefined
          ? undefined
          : {
              translation: t ? toVec3(t.value) : node.transform.translation,
              rotation: r ? toQuat(r.value) : node.transform.rotation,
              scale: s ? toVec3(s.value) : node.transform.scale,
            };
      },
    );
    const world = readComposition()(local);
    if (policy.world.length === 0)
      return { world, weights, violations, deferredDrivers: [] };

    const localById = new Map(
      entries.map(
        ({ node }, at) => [node.id, local[at] ?? node.transform] as const,
      ),
    );
    const deferredDrivers = policy.driveWorld(world, localById);
    return { world, weights, violations, deferredDrivers };
  };
}

/**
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

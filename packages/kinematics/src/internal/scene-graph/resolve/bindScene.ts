import {
  AutoMovieGeometryKeyframesOperations,
  AutoMovieGeometrySceneGraphOperations,
} from "@automovie/geometry";
import {
  IAutoMovieChannelLimit,
  IAutoMovieDriver,
  IAutoMovieNode,
  type IAutoMovieChannel,
  type IAutoMovieClip,
  type IAutoMovieResolveInput,
  type IAutoMovieResolveOutput,
  type IAutoMovieResolveViolation,
  type IAutoMovieSampledChannel,
  type IAutoMovieTransform,
  type IAutoMovieValueDriver,
} from "@automovie/interface";

import { applyKeyedChannelLimit } from "../../animation-channels/applyKeyedChannelLimit";
import { prepareProjectClipSequence } from "../../keyframes/clip-playback/prepareProjectClipSequence";
import { indexNodeChildren } from "../indexNodeChildren";
import { bindProfile } from "./bindProfile";
import { orderValueDrivers } from "./orderValueDrivers";
import { prepareApplyCopy } from "./prepareApplyCopy";
import { prepareApplyDriven } from "./prepareApplyDriven";
import { prepareDrivenBreaches } from "./prepareDrivenBreaches";
import { prepareResolveWorldDrivers } from "./prepareResolveWorldDrivers";
import { prepareSceneComposition } from "./prepareSceneComposition";

type IPreparedClipSequence = AutoMovieGeometryKeyframesOperations.IPreparedClipSequence;
type IPreparedTrack = AutoMovieGeometryKeyframesOperations.IPreparedTrack;
type IPreparedTracks = AutoMovieGeometryKeyframesOperations.IPreparedTracks;
const prepareClipSequence = AutoMovieGeometryKeyframesOperations.prepareClipSequence;
const prepareTracks = AutoMovieGeometryKeyframesOperations.prepareTracks;
const channelKey = AutoMovieGeometrySceneGraphOperations.channelKey;

/**
 * Prepare the scene graph, their clip channels and resolution policy.
 *
 * Clip tracks are bound once to node slots and transform paths at preparation
 * (as in Three.js `PropertyBinding::bind`, 55ac1a2,
 * `src/animation/PropertyBinding.js:73`, MIT, and Godot's
 * `AnimationMixer::_update_caches`, 8bcb7986fa,
 * `scene/animation/animation_mixer.cpp:662`, MIT), so frames without value
 * drivers sample directly into bound slots with zero per-frame string map
 * construction, zero static-node lookups and zero per-frame track validation
 * on valid scenes.
 *
 * The limits clamp the sampled values. A driver of the world writes after them,
 * so its nodes are compared with their limits once more: a breach is told and
 * stays drawn, as does the distance to a goal that a chain does not reach.
 */
export function bindScene(
  input: Omit<IAutoMovieResolveInput, "seconds">,
  copyDeferred: boolean = true,
): (t: number) => IAutoMovieResolveOutput {
  const nodes: readonly IAutoMovieNode[] = input.nodes;
  const nodesById: Map<string, IAutoMovieNode> = new Map();
  const nodeIndexById: Map<string, number> = new Map();
  for (let index: number = 0; index < nodes.length; ++index) {
    const node: IAutoMovieNode = nodes[index]!;
    if (nodesById.has(node.id)) throw new Error("Duplicate node " + node.id);
    nodesById.set(node.id, node);
    nodeIndexById.set(node.id, index);
  }
  const source = input.clip === null
    ? null
    : prepareBoundClipSource(input.clip, nodes, nodeIndexById);
  const policy = (() => {
    const limits: ILimitEntry[] = [];
    const drivers: IAutoMovieDriver[] = [];
    for (const application of input.profiles ?? []) {
      const bound = bindProfile(application);
      for (const limit of bound.limits)
        limits.push({ limit, profile: application.profile.id });
      drivers.push(...bound.drivers);
    }
    for (const limit of input.limits) limits.push({ limit, profile: null });
    drivers.push(...(input.drivers ?? []));
    const channel: IAutoMovieValueDriver[] = [];
    const world: IAutoMovieDriver[] = [];
    for (const driver of drivers)
      if (driver.type === "copy" || driver.type === "driven")
        channel.push(driver);
      else world.push(driver);
    const keyed = limits.map((entry) => ({
      ...entry,
      key: channelKey(entry.limit.channel),
    }));
    return {
      limits: keyed,
      channel: orderValueDrivers(channel).map((driver) =>
        driver.type === "copy"
          ? prepareApplyCopy(driver, nodesById)
          : prepareApplyDriven(driver),
      ),
      driveWorld: world.length ? prepareResolveWorldDrivers(world, indexNodeChildren(nodes)) : null,
      findDriven: prepareDrivenBreaches(world.length ? keyed : [], nodesById),
    };
  })();
  const compose = prepareSceneComposition(nodes, nodeIndexById);

  return (t): IAutoMovieResolveOutput => {
    const weights: Map<string, number[]> = new Map();
    const violations: IAutoMovieResolveViolation[] = [];
    const local: (IAutoMovieTransform | undefined)[] = [];

    if (policy.channel.length === 0) {
      if (source !== null) {
        const useAll: boolean = policy.limits.length > 0;
        const values: (number[] | undefined)[] = useAll
          ? source.sampleAll(t)
          : source.sampleNodes(t);
        const missingList: readonly IMissingNodeSlot[] = useAll
          ? source.missingAll
          : source.missingNodes;
        for (const slot of missingList)
          if (values[slot.sampleIndex] !== undefined)
            throw new Error(
              `sampled channel "${slot.key}" references missing node "${slot.node}"`,
            );
        if (useAll) {
          for (const entry of policy.limits) {
            const key: string = entry.key;
            const place: number | undefined = source.placeByKey.get(key);
            if (place === undefined) continue;
            const current: number[] | undefined = values[place];
            if (current === undefined) continue;
            const outcome = applyKeyedChannelLimit(current, entry.limit, key);
            values[place] = outcome.value;
            for (const v of outcome.violations)
              violations.push(
                entry.profile === null
                  ? { ...v, channel: key }
                  : { ...v, channel: key, profile: entry.profile },
              );
          }
        }
        const weightSlots: readonly IWeightSlot[] = useAll
          ? source.weightAll
          : source.weightNodes;
        for (const { nodeId, sampleIndex } of weightSlots) {
          const w: number[] | undefined = values[sampleIndex];
          if (w !== undefined) weights.set(nodeId, w);
        }
        const trsSlots: readonly IAnimatedNodeSlot[] = useAll
          ? source.trsAll
          : source.trsNodes;
        for (const { nodeIndex, node, tSlot, rSlot, sSlot } of trsSlots) {
          const tv: number[] | undefined = tSlot < 0
            ? undefined
            : values[tSlot];
          const rv: number[] | undefined = rSlot < 0
            ? undefined
            : values[rSlot];
          const sv: number[] | undefined = sSlot < 0
            ? undefined
            : values[sSlot];
          if (tv === undefined && rv === undefined && sv === undefined)
            continue;
          local[nodeIndex] = {
            translation: tv !== undefined ? toVec3(tv) : node.transform.translation,
            rotation: rv !== undefined ? toQuat(rv) : node.transform.rotation,
            scale: sv !== undefined ? toVec3(sv) : node.transform.scale,
          };
        }
      }
    } else {
      const sampled: Map<string, IAutoMovieSampledChannel> = new Map();
      if (source !== null) source.sampleIntoMap(t, sampled);
      for (const drive of policy.channel) drive(sampled);
      validateSampledNodeChannels(sampled, nodesById);
      for (const entry of policy.limits) {
        const key: string = entry.key;
        const hit: IAutoMovieSampledChannel | undefined = sampled.get(key);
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
      // Read only touched node channels (O(|sampled|)) instead of scanning all
      // static nodes, then emit weights in declared node order.
      const touchedT: (number[] | undefined)[] = [];
      const touchedR: (number[] | undefined)[] = [];
      const touchedS: (number[] | undefined)[] = [];
      const touchedW: (number[] | undefined)[] = [];
      const touchedTrsIndices: number[] = [];
      const touchedWeightIndices: number[] = [];
      const seenTrs: Set<number> = new Set();
      for (const hit of sampled.values()) {
        if (hit.channel.kind !== "node") continue;
        const index: number | undefined = nodeIndexById.get(hit.channel.node);
        if (index === undefined) continue;
        switch (hit.channel.path) {
          case "translation":
            touchedT[index] = hit.value;
            if (!seenTrs.has(index)) {
              seenTrs.add(index);
              touchedTrsIndices.push(index);
            }
            break;
          case "rotation":
            touchedR[index] = hit.value;
            if (!seenTrs.has(index)) {
              seenTrs.add(index);
              touchedTrsIndices.push(index);
            }
            break;
          case "scale":
            touchedS[index] = hit.value;
            if (!seenTrs.has(index)) {
              seenTrs.add(index);
              touchedTrsIndices.push(index);
            }
            break;
          case "weights":
            if (touchedW[index] === undefined) touchedWeightIndices.push(index);
            touchedW[index] = hit.value;
            break;
        }
      }
      if (touchedWeightIndices.length > 1)
        touchedWeightIndices.sort((a: number, b: number): number => a - b);
      for (const index of touchedWeightIndices)
        weights.set(nodes[index]!.id, touchedW[index]!);
      for (const index of touchedTrsIndices) {
        const node: IAutoMovieNode = nodes[index]!;
        const tv: number[] | undefined = touchedT[index];
        const rv: number[] | undefined = touchedR[index];
        const sv: number[] | undefined = touchedS[index];
        local[index] = {
          translation: tv !== undefined ? toVec3(tv) : node.transform.translation,
          rotation: rv !== undefined ? toQuat(rv) : node.transform.rotation,
          scale: sv !== undefined ? toVec3(sv) : node.transform.scale,
        };
      }
    }

    const world: Map<string, number[]> = compose(local);
    if (!policy.driveWorld)
      return { world, weights, violations, misses: [], deferredDrivers: [] };

    const localById: Map<string, IAutoMovieTransform> = new Map();
    for (let index: number = 0; index < nodes.length; ++index) {
      const node: IAutoMovieNode = nodes[index]!;
      localById.set(node.id, local[index] ?? node.transform);
    }
    const { deferred, misses } = policy.driveWorld(world, localById);
    violations.push(...policy.findDriven(world, localById));
    return {
      world,
      weights,
      violations,
      misses,
      deferredDrivers: copyDeferred ? structuredClone(deferred) : deferred,
    };
  };
}

/**
 * Bind a single clip or clip sequence once to node slots and direct value
 * readers, separating node-only sampling from full-channel sampling.
 */
function prepareBoundClipSource(
  clipInput: IAutoMovieClip | readonly IAutoMovieClip[],
  nodes: readonly IAutoMovieNode[],
  nodeIndexById: ReadonlyMap<string, number>,
): IBoundClipSource {
  let keys: readonly string[];
  let channels: readonly IAutoMovieChannel[];
  let sampleAll: (t: number) => (number[] | undefined)[];
  let sampleNodes: (t: number) => (number[] | undefined)[];
  let nodePlaces: number[];

  if (Array.isArray(clipInput)) {
    const sequence: IPreparedClipSequence = prepareClipSequence(clipInput);
    keys = sequence.keys;
    const channelByKey: Map<string, IAutoMovieChannel> = new Map();
    for (const clip of sequence.clips) {
      for (let i: number = 0; i < clip.keys.length; ++i) {
        const key: string = clip.keys[i]!;
        if (!channelByKey.has(key))
          channelByKey.set(key, clip.tracks[i]!.channel);
      }
    }
    channels =
      keys.map((key: string): IAutoMovieChannel => channelByKey.get(key)!);
    const allPlaces: number[] = keys.map(
      (_: string, place: number): number => place,
    );
    nodePlaces = [];
    for (let place: number = 0; place < channels.length; ++place)
      if (channels[place]!.kind === "node") nodePlaces.push(place);
    sampleAll = prepareProjectClipSequence(sequence, allPlaces);
    sampleNodes =
      nodePlaces.length === allPlaces.length
        ? sampleAll
        : prepareProjectClipSequence(sequence, nodePlaces);
  } else {
    const prepared: IPreparedTracks = prepareTracks(
      clipInput as IAutoMovieClip,
    );
    keys = prepared.keys;
    channels =
      prepared.tracks.map((track: IPreparedTrack): IAutoMovieChannel => track.channel);
    nodePlaces = [];
    const nodeTrackList: IPreparedTrack[] = [];
    const nodeClockIndices: number[] = [];
    const clockSeen: Set<number> = new Set();
    for (let place: number = 0; place < prepared.tracks.length; ++place) {
      const track: IPreparedTrack = prepared.tracks[place]!;
      if (track.channel.kind !== "node") continue;
      nodePlaces.push(place);
      nodeTrackList.push(track);
      if (track.clock >= 0 && !clockSeen.has(track.clock)) {
        clockSeen.add(track.clock);
        nodeClockIndices.push(track.clock);
      }
    }
    sampleAll = (t: number): (number[] | undefined)[] => {
      const time: number = prepared.normalize(t);
      const segments: number[] = prepared.clocks.map(
        (segmentAt: (time: number) => number): number => segmentAt(time),
      );
      return prepared.tracks.map((track: IPreparedTrack): number[] =>
        track.read(time, track.clock < 0 ? 0 : segments[track.clock]!),
      );
    };
    sampleNodes =
      nodePlaces.length === prepared.tracks.length
        ? sampleAll
        : (t: number): (number[] | undefined)[] => {
            const time: number = prepared.normalize(t);
            const segments: number[] = [];
            for (const clockIndex of nodeClockIndices)
              segments[clockIndex] = prepared.clocks[clockIndex]!(time);
            return nodeTrackList.map((track: IPreparedTrack): number[] =>
              track.read(time, track.clock < 0 ? 0 : segments[track.clock]!),
            );
          };
  }

  const placeByKey: Map<string, number> = new Map();
  for (let place: number = 0; place < keys.length; ++place)
    placeByKey.set(keys[place]!, place);

  const allSlots = buildBoundNodeSlots(
    keys,
    channels,
    keys.map((_: string, place: number): number => place),
    nodes,
    nodeIndexById,
  );
  const nodeSlots =
    nodePlaces.length === keys.length
      ? allSlots
      : buildBoundNodeSlots(keys, channels, nodePlaces, nodes, nodeIndexById);

  function sampleIntoMap(
    t: number,
    sampled: Map<string, IAutoMovieSampledChannel>,
  ): void {
    const values: (number[] | undefined)[] = sampleAll(t);
    for (let place: number = 0; place < keys.length; ++place) {
      const value: number[] | undefined = values[place];
      if (value !== undefined)
        sampled.set(keys[place]!, { channel: { ...channels[place]! }, value });
    }
  }

  return {
    placeByKey,
    sampleAll,
    sampleNodes,
    sampleIntoMap,
    trsAll: allSlots.trs,
    weightAll: allSlots.weights,
    missingAll: allSlots.missing,
    trsNodes: nodeSlots.trs,
    weightNodes: nodeSlots.weights,
    missingNodes: nodeSlots.missing,
  };
}

/**
 * Group bound node channels by target node index once at preparation, sorting
 * weight slots by declared node order so output map iteration stays identical.
 */
function buildBoundNodeSlots(
  keys: readonly string[],
  channels: readonly IAutoMovieChannel[],
  places: readonly number[],
  nodes: readonly IAutoMovieNode[],
  nodeIndexById: ReadonlyMap<string, number>,
): IBoundNodeSlots {
  const missing: IMissingNodeSlot[] = [];
  const weights: IWeightSlot[] = [];
  const trsByNode: Map<number, IMutableAnimatedNodeSlot> = new Map();
  for (let sampleIndex: number = 0; sampleIndex < places.length; ++sampleIndex) {
    const place: number = places[sampleIndex]!;
    const channel: IAutoMovieChannel = channels[place]!;
    if (channel.kind !== "node") continue;
    const nodeIndex: number | undefined = nodeIndexById.get(channel.node);
    if (nodeIndex === undefined) {
      missing.push({ sampleIndex, key: keys[place]!, node: channel.node });
      continue;
    }
    if (channel.path === "weights") {
      weights.push({ nodeIndex, nodeId: nodes[nodeIndex]!.id, sampleIndex });
      continue;
    }
    let slot: IMutableAnimatedNodeSlot | undefined = trsByNode.get(nodeIndex);
    if (slot === undefined) {
      slot = {
        nodeIndex,
        node: nodes[nodeIndex]!,
        tSlot: -1,
        rSlot: -1,
        sSlot: -1,
      };
      trsByNode.set(nodeIndex, slot);
    }
    if (channel.path === "translation") slot.tSlot = sampleIndex;
    else if (channel.path === "rotation") slot.rSlot = sampleIndex;
    else slot.sSlot = sampleIndex;
  }
  if (weights.length > 1)
    weights.sort(
      (a: IWeightSlot, b: IWeightSlot): number => a.nodeIndex - b.nodeIndex,
    );
  return {
    trs: Array.from(trsByNode.values()),
    weights,
    missing,
  };
}

/**
 * One limit to apply, tagged with the profile it came from (null = direct).
 */
interface ILimitEntry {
  limit: IAutoMovieChannelLimit;
  profile: string | null;
}

interface IBoundClipSource {
  readonly placeByKey: ReadonlyMap<string, number>;
  readonly sampleAll: (t: number) => (number[] | undefined)[];
  readonly sampleNodes: (t: number) => (number[] | undefined)[];
  readonly sampleIntoMap: (
    t: number,
    sampled: Map<string, IAutoMovieSampledChannel>,
  ) => void;
  readonly trsAll: readonly IAnimatedNodeSlot[];
  readonly weightAll: readonly IWeightSlot[];
  readonly missingAll: readonly IMissingNodeSlot[];
  readonly trsNodes: readonly IAnimatedNodeSlot[];
  readonly weightNodes: readonly IWeightSlot[];
  readonly missingNodes: readonly IMissingNodeSlot[];
}

interface IBoundNodeSlots {
  readonly trs: readonly IAnimatedNodeSlot[];
  readonly weights: readonly IWeightSlot[];
  readonly missing: readonly IMissingNodeSlot[];
}

interface IAnimatedNodeSlot {
  readonly nodeIndex: number;
  readonly node: IAutoMovieNode;
  readonly tSlot: number;
  readonly rSlot: number;
  readonly sSlot: number;
}

interface IMutableAnimatedNodeSlot {
  readonly nodeIndex: number;
  readonly node: IAutoMovieNode;
  tSlot: number;
  rSlot: number;
  sSlot: number;
}

interface IWeightSlot {
  readonly nodeIndex: number;
  readonly nodeId: string;
  readonly sampleIndex: number;
}

interface IMissingNodeSlot {
  readonly sampleIndex: number;
  readonly key: string;
  readonly node: string;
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

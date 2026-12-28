import type { IGltfAnimation } from "./IGltfAnimation";
import type { IGltfAsset } from "./IGltfAsset";
import type { IGltfChannelTarget } from "./IGltfChannelTarget";
import type { IGltfCollapsedKey } from "./IGltfCollapsedKey";
import type { IGltfJoin } from "./IGltfJoin";
import type { IGltfJoinedShot } from "./IGltfJoinedShot";
import type { IGltfNode } from "./IGltfNode";
import type { IGltfStream } from "./IGltfStream";
import type { IGltfView } from "./IGltfView";
import { appendGltfAnimationStream } from "./appendGltfAnimationStream";

/**
 * Put prepared shots into one document that plays them on one clock.
 *
 * Each shot keeps its nodes below a node of its own, which is visible in the seconds of
 * the shot only. One animation holds the keys of all shots, moved to the clock of the
 * file, and these switches. Streams and pictures that two shots share are written once.
 *
 * Key times are rounded to float32 without perturbation. When adjacent keys collide at
 * the same float32 instant, they merge onto that instant with the right-side value
 * (keeping the first key's incoming tangent for `CUBICSPLINE`) and the lost keys are
 * reported in `collapsed`.
 *
 * @param end Second at which the file ends. What is shown last stays visible.
 * @returns Null if the streams do not fit in the limit.
 * @reference [glTF](https://github.com/KhronosGroup/glTF): KHR_node_visibility extension
 */
export function joinGltfShots(
  shots: readonly IGltfJoinedShot[],
  name: IGltfAsset["name"],
  end: number,
  limit: number,
): IGltfJoin | null {
  const file: IGltfAsset = {
    name,
    buffer: { length: 0, limit, views: [], streams: [], accessors: [] },
    roots: [],
    nodes: [],
    movable: new Map(),
    cameraNodes: new Map(),
    meshes: [],
    meshNames: [],
    materials: [],
    images: [],
    cameras: [],
    lights: [],
    skins: [],
    animations: [],
    textures: [],
    samplers: [],
    required: new Set(),
  };
  const animation: IGltfAnimation = {
    name: "film",
    channels: [],
    samplers: [],
  };
  const held: Map<ArrayLike<number>, { view: number; component: number }[]> =
    new Map();
  const sharedAccessors: Map<string, number> = new Map();
  const imagesByBytes: Map<Uint8Array, Map<string, number>> = new Map();
  const holders: IGltfNode[] = [];
  const places: ((pointer: string) => string)[] = [];
  const collapsed: IGltfCollapsedKey[] = [];
  let drift: IGltfJoin["drift"] = { seconds: 0, at: 0 };
  let full: boolean = false;
  for (const [shotIndex, shot] of shots.entries())
    places.push(append(shotIndex, shot));
  const holder: number = file.nodes.length;
  for (const [index, node] of holders.entries()) {
    file.roots.push(file.nodes.length);
    file.nodes.push(node);
    show(index, holder + index, shots[index]!.shown);
  }
  if (animation.channels.length) file.animations.push(animation);
  return full ? null : { asset: file, places, holder, drift, collapsed };

  function append(
    shotIndex: number,
    { asset, name: title, lead, shown }: IGltfJoinedShot,
  ): (pointer: string) => string {
    const { buffer } = asset;
    const nodes: number = file.nodes.length;
    const meshes: number = file.meshes.length;
    const materials: number = file.materials.length;
    const skins: number = file.skins.length;
    const cameras: number = file.cameras.length;
    const lights: number = file.lights.length;
    const textures: number = file.textures.length;
    const samplers: number = file.samplers.length;
    const channels: number = animation.channels.length;
    const keys: number = animation.samplers.length;
    const pictures: number[] = asset.images.map((image): number => {
      let byMime: Map<string, number> | undefined = imagesByBytes.get(
        image.bytes,
      );
      const known: number | undefined = byMime?.get(image.mimeType);
      if (known !== undefined) return known;
      const index: number = file.images.push(image) - 1;
      if (byMime === undefined) {
        byMime = new Map();
        imagesByBytes.set(image.bytes, byMime);
      }
      byMime.set(image.mimeType, index);
      return index;
    });
    const moved = (list: readonly number[], shift: number): number[] =>
      list.map((index): number => index + shift);

    const clocks: Set<number> = new Set(
      asset.animations.flatMap((item) =>
        item.samplers.map(({ input }) => input),
      ),
    );
    const delayedByClock: Map<number, IDelayedClock> = new Map();
    for (const clockIndex of clocks) {
      const accessor = buffer.accessors[clockIndex]!;
      delayedByClock.set(
        clockIndex,
        planDelay(buffer.streams[accessor.bufferView!]!.values, lead),
      );
    }
    const replacedOutputs: Set<number> = new Set();
    const keptOutputs: Set<number> = new Set();
    for (const item of asset.animations)
      for (const sampler of item.samplers)
        if (delayedByClock.get(sampler.input)!.dropped > 0)
          replacedOutputs.add(sampler.output);
        else keptOutputs.add(sampler.output);

    const accessorMap: number[] = new Array<number>(
      buffer.accessors.length,
    ).fill(-1);
    for (const [index, accessor] of buffer.accessors.entries()) {
      if (clocks.has(index)) {
        const delayed: IDelayedClock = delayedByClock.get(index)!;
        const written: number = appendGltfAnimationStream(
          file.buffer,
          delayed.times,
          "SCALAR",
          true,
        );
        full ||= written < 0;
        accessorMap[index] = written;
        continue;
      }
      if (replacedOutputs.has(index) && !keptOutputs.has(index)) continue;
      const mappedView: number | undefined =
        accessor.bufferView === undefined
          ? undefined
          : copy(asset, accessor.bufferView);
      const shareKey: string | null =
        mappedView !== undefined && accessor.sparse === undefined
          ? JSON.stringify([
              mappedView,
              accessor.componentType,
              accessor.type,
              accessor.count,
              accessor.min ?? null,
              accessor.max ?? null,
            ])
          : null;
      const existing: number | undefined =
        shareKey === null ? undefined : sharedAccessors.get(shareKey);
      if (existing !== undefined) {
        accessorMap[index] = existing;
        continue;
      }
      const nextAccessor: number = file.buffer.accessors.length;
      accessorMap[index] = nextAccessor;
      if (shareKey !== null) sharedAccessors.set(shareKey, nextAccessor);
      file.buffer.accessors.push({
        ...accessor,
        ...(mappedView === undefined ? {} : { bufferView: mappedView }),
        ...(accessor.sparse && {
          sparse: {
            count: accessor.sparse.count,
            indices: {
              ...accessor.sparse.indices,
              bufferView: copy(asset, accessor.sparse.indices.bufferView),
            },
            values: {
              bufferView: copy(asset, accessor.sparse.values.bufferView),
            },
          },
        }),
      });
    }
    const attributes = (
      list: Readonly<Record<string, number>>,
    ): Record<string, number> =>
      Object.fromEntries(
        Object.entries(list).map(([key, index]) => [key, accessorMap[index]!]),
      );

    for (const node of asset.nodes)
      file.nodes.push({
        ...node,
        ...(node.children && { children: moved(node.children, nodes) }),
        ...(node.mesh === undefined ? {} : { mesh: node.mesh + meshes }),
        ...(node.skin === undefined ? {} : { skin: node.skin + skins }),
        ...(node.camera === undefined ? {} : { camera: node.camera + cameras }),
        ...(node.extensions?.KHR_lights_punctual && {
          extensions: {
            KHR_lights_punctual: {
              light: node.extensions.KHR_lights_punctual.light + lights,
            },
          },
        }),
      });
    for (const primitives of asset.meshes)
      file.meshes.push(
        primitives.map((primitive) => ({
          ...primitive,
          attributes: attributes(primitive.attributes),
          material: primitive.material + materials,
          ...(primitive.indices === undefined
            ? {}
            : { indices: accessorMap[primitive.indices]! }),
          ...(primitive.targets && {
            targets: primitive.targets.map(attributes),
          }),
        })),
      );
    file.meshNames.push(...asset.meshNames);
    for (const skin of asset.skins)
      file.skins.push({
        ...skin,
        skeleton: skin.skeleton + nodes,
        joints: moved(skin.joints, nodes),
        inverseBindMatrices: accessorMap[skin.inverseBindMatrices]!,
      });
    for (const material of asset.materials)
      file.materials.push(retexture(material, textures));
    for (const texture of asset.textures)
      file.textures.push({
        ...texture,
        ...(texture.source === undefined
          ? {}
          : { source: pictures[texture.source]! }),
        sampler: texture.sampler + samplers,
      });
    file.samplers.push(...asset.samplers);
    file.cameras.push(...asset.cameras);
    file.lights.push(...asset.lights);
    for (const extension of asset.required) file.required.add(extension);
    const shifts: Readonly<Record<string, (index: number) => number>> = {
      nodes: (index) => index + nodes,
      meshes: (index) => index + meshes,
      materials: (index) => index + materials,
      accessors: (index) => accessorMap[index]!,
      skins: (index) => index + skins,
      cameras: (index) => index + cameras,
      textures: (index) => index + textures,
      samplers: (index) => index + samplers,
      images: (index) => pictures[index]!,
      "animations/0/channels": (index) => index + channels,
      "extensions/KHR_lights_punctual/lights": (index) => index + lights,
    };
    const place = (pointer: string): string =>
      pointer.replace(
        TABLE,
        (whole: string, table: string, index: string): string =>
          Object.hasOwn(shifts, table)
            ? `/${table}/${shifts[table]!(Number(index))}`
            : whole,
      );
    for (const item of asset.animations) {
      const collapsedSamplers: Map<number, IDelayedClock> = new Map();
      for (const [samplerIndex, sampler] of item.samplers.entries()) {
        const delayed: IDelayedClock = delayedByClock.get(sampler.input)!;
        let output: number;
        if (delayed.dropped > 0) {
          output = writeMergedOutput(
            asset,
            sampler.output,
            delayed,
            sampler.interpolation,
          );
          if (accessorMap[sampler.output] === -1)
            accessorMap[sampler.output] = output;
          collapsedSamplers.set(samplerIndex, delayed);
        } else {
          output = accessorMap[sampler.output]!;
        }
        animation.samplers.push({
          ...sampler,
          input: accessorMap[sampler.input]!,
          output,
        });
      }
      for (const [channelIndex, channel] of item.channels.entries()) {
        const joinedChannel: number = animation.channels.length;
        animation.channels.push({
          sampler: channel.sampler + keys,
          target:
            "node" in channel.target
              ? { ...channel.target, node: channel.target.node + nodes }
              : point(
                  place(channel.target.extensions.KHR_animation_pointer.pointer),
                ),
        });
        const dropped: IDelayedClock | undefined = collapsedSamplers.get(
          channel.sampler,
        );
        if (dropped !== undefined)
          collapsed.push({
            shot: shotIndex,
            channel: channelIndex,
            joinedChannel,
            count: dropped.dropped,
            at: dropped.firstDroppedAt,
            mergedTo: dropped.firstMergedTo,
          });
      }
    }
    holders.push({
      name: name("node", title),
      ...(asset.roots.length ? { children: moved(asset.roots, nodes) } : {}),
      extensions: { KHR_node_visibility: { visible: shown?.[0] === 0 } },
    });
    file.required.add("KHR_node_visibility");
    return place;
  }

  /** Write a merged output stream whose keys match a collapsed float32 clock. */
  function writeMergedOutput(
    asset: IGltfAsset,
    outputIndex: number,
    delayed: IDelayedClock,
    interpolation: IGltfAnimation["samplers"][number]["interpolation"],
  ): number {
    const accessor = asset.buffer.accessors[outputIndex]!;
    const values: ArrayLike<number> =
      asset.buffer.streams[accessor.bufferView!]!.values;
    const oldCount: number = delayed.originalCount;
    const stride: number = values.length / oldCount;
    const merged: Float32Array = new Float32Array(delayed.runs.length * stride);
    const width: number = interpolation === "CUBICSPLINE" ? stride / 3 : stride;
    for (let k: number = 0; k < delayed.runs.length; ++k) {
      const [first, last] = delayed.runs[k]!;
      const dst: number = k * stride;
      if (interpolation === "CUBICSPLINE" && first !== last) {
        const firstSrc: number = first * stride;
        const lastSrc: number = last * stride;
        for (let c: number = 0; c < width; ++c)
          merged[dst + c] = values[firstSrc + c]!;
        for (let c: number = width; c < stride; ++c)
          merged[dst + c] = values[lastSrc + c]!;
      } else {
        const lastSrc: number = last * stride;
        for (let c: number = 0; c < stride; ++c)
          merged[dst + c] = values[lastSrc + c]!;
      }
    }
    const index: number = appendGltfAnimationStream(
      file.buffer,
      merged,
      accessor.type as "SCALAR" | "VEC3" | "VEC4",
      false,
    );
    full ||= index < 0;
    return index;
  }

  /** The view of a stream in the file, which an earlier shot can have written. */
  function copy({ buffer }: IGltfAsset, index: number): number {
    const view: IGltfView = buffer.views[index]!;
    // Each view of a prepared shot is written by the stream of its own index.
    const { component, values }: IGltfStream = buffer.streams[index]!;
    return put(values, component, view.byteLength, view.target);
  }

  function put(
    values: ArrayLike<number>,
    component: IGltfStream["component"],
    byteLength: number,
    target?: IGltfView["target"],
  ): number {
    const { buffer } = file;
    let rows: { view: number; component: number }[] | undefined = held.get(
      values,
    );
    if (rows === undefined) held.set(values, (rows = []));
    const known = rows.find((row): boolean => {
      const view: IGltfView = buffer.views[row.view]!;
      return (
        row.component === component &&
        view.byteLength === byteLength &&
        view.target === target
      );
    });
    if (known) return known.view;
    const offset: number = Math.ceil(buffer.length / 4) * 4;
    if (byteLength > limit - offset) {
      full = true;
      return -1;
    }
    const view: number = buffer.views.length;
    buffer.views.push({
      buffer: 0,
      byteOffset: offset,
      byteLength,
      ...(target === undefined ? {} : { target }),
    });
    buffer.streams.push({ offset, component, values });
    buffer.length = offset + byteLength;
    rows.push({ view, component });
    return view;
  }

  /** Round the times of one shot to float32 on the file clock and coalesce collisions. */
  function planDelay(times: ArrayLike<number>, lead: number): IDelayedClock {
    const unique: number[] = [];
    const runs: [number, number][] = [];
    let dropped: number = 0;
    let firstDroppedAt: number = 0;
    let firstMergedTo: number = 0;
    for (let i: number = 0; i < times.length; ++i) {
      const second: number = lead + times[i]!;
      const rounded: number = Math.fround(second);
      const error: number = Math.abs(rounded - second);
      if (error > drift.seconds) drift = { seconds: error, at: second };
      if (unique.length > 0 && rounded <= unique[unique.length - 1]!) {
        if (dropped === 0) {
          firstDroppedAt = lead + times[runs[runs.length - 1]![1]]!;
          firstMergedTo = unique[unique.length - 1]!;
        }
        runs[runs.length - 1]![1] = i;
        ++dropped;
      } else {
        unique.push(rounded);
        runs.push([i, i]);
      }
    }
    return {
      originalCount: times.length,
      times: Float32Array.from(unique),
      runs,
      dropped,
      firstDroppedAt,
      firstMergedTo,
    };
  }

  /** Switch the node of a shot on and off, unless it stays as it is at second zero. */
  function show(
    shotIndex: number,
    node: number,
    shown: IGltfJoinedShot["shown"],
  ): void {
    if (shown === null || shown[0] >= shown[1]) return;
    const [first, last] = shown;
    const switches: [number, number][] = [[0, first === 0 ? 1 : 0]];
    if (first > 0) switches.push([first, 1]);
    if (last < end) switches.push([last, 0]);
    if (switches.length === 1) return;
    const delayed: IDelayedClock = planDelay(
      switches.map(([second]): number => second),
      0,
    );
    const merged: readonly [number, number][] = delayed.runs.map(
      ([, right]: readonly [number, number], k: number): [number, number] => [
        delayed.times[k]!,
        switches[right]![1],
      ],
    );
    if (merged[0]![0] === 0) {
      file.nodes[node] = {
        ...file.nodes[node]!,
        extensions: { KHR_node_visibility: { visible: merged[0]![1] === 1 } },
      };
    }
    if (merged.length === 1) {
      if (delayed.dropped > 0)
        collapsed.push({
          shot: shotIndex,
          channel: null,
          joinedChannel: null,
          count: delayed.dropped,
          at: delayed.firstDroppedAt,
          mergedTo: delayed.firstMergedTo,
        });
      return;
    }
    const input: number = appendGltfAnimationStream(
      file.buffer,
      delayed.times,
      "SCALAR",
      true,
    );
    full ||= input < 0;
    const output: number = file.buffer.accessors.length;
    file.buffer.accessors.push({
      bufferView: put(
        Uint8Array.from(merged, ([, on]): number => on),
        5121,
        merged.length,
      ),
      componentType: 5121,
      type: "SCALAR",
      count: merged.length,
    });
    const joinedChannel: number = animation.channels.length;
    animation.channels.push({
      sampler: animation.samplers.length,
      target: point(`/nodes/${node}/extensions/KHR_node_visibility/visible`),
    });
    animation.samplers.push({ input, output, interpolation: "STEP" });
    file.required.add("KHR_animation_pointer");
    if (delayed.dropped > 0)
      collapsed.push({
        shot: shotIndex,
        channel: null,
        joinedChannel,
        count: delayed.dropped,
        at: delayed.firstDroppedAt,
        mergedTo: delayed.firstMergedTo,
      });
  }
}

interface IDelayedClock {
  readonly originalCount: number;
  readonly times: Float32Array;
  readonly runs: readonly (readonly [first: number, last: number])[];
  readonly dropped: number;
  readonly firstDroppedAt: number;
  readonly firstMergedTo: number;
}

/** The table and the index at the head of an address. */
const TABLE: RegExp =
  /^\/(animations\/0\/channels|extensions\/KHR_lights_punctual\/lights|\w+)\/(\d+)/u;

function point(pointer: string): IGltfChannelTarget {
  return {
    path: "pointer",
    extensions: { KHR_animation_pointer: { pointer } },
  };
}

/** The same record with every texture that it names at its new index. */
function retexture<T>(value: T, shift: number): T {
  if (typeof value !== "object" || value === null || Array.isArray(value))
    return value;
  return Object.fromEntries(
    Object.entries(value).map(
      ([key, item]: [string, unknown]): [string, unknown] => [
        key,
        key === "index" && typeof item === "number"
          ? item + shift
          : retexture(item, shift),
      ],
    ),
  ) as T;
}

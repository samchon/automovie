import type { IGltfAnimation } from "./IGltfAnimation";
import type { IGltfAsset } from "./IGltfAsset";
import type { IGltfChannelTarget } from "./IGltfChannelTarget";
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
  const held: Map<ArrayLike<number>, { view: number; component: number }[]> = new Map();
  const imagesByBytes: Map<Uint8Array, Map<string, number>> = new Map();
  const holders: IGltfNode[] = [];
  const places: ((pointer: string) => string)[] = [];
  let drift: IGltfJoin["drift"] = { seconds: 0, at: 0 };
  let full: boolean = false;
  for (const shot of shots) places.push(append(shot));
  const holder: number = file.nodes.length;
  for (const [index, node] of holders.entries()) {
    file.roots.push(file.nodes.length);
    file.nodes.push(node);
    show(holder + index, shots[index]!.shown);
  }
  if (animation.channels.length) file.animations.push(animation);
  return full ? null : { asset: file, places, holder, drift };

  function append(
    { asset, name: title, lead, shown }: IGltfJoinedShot,
  ): (
    pointer: string,
  ) => string {
    const { buffer } = asset;
    const nodes: number = file.nodes.length;
    const meshes: number = file.meshes.length;
    const materials: number = file.materials.length;
    const accessors: number = file.buffer.accessors.length;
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
    const attributes = (
      list: Readonly<Record<string, number>>,
    ): Record<string, number> =>
      Object.fromEntries(
        Object.entries(list).map(([key, index]) => [key, index + accessors]),
      );
    const clocks: Set<number> = new Set(
      asset.animations.flatMap((item) =>
        item.samplers.map(({ input }) => input),
      ),
    );
    for (const [index, accessor] of buffer.accessors.entries()) {
      if (clocks.has(index)) {
        delay(buffer.streams[accessor.bufferView!]!.values, lead);
        continue;
      }
      file.buffer.accessors.push({
        ...accessor,
        ...(accessor.bufferView === undefined
          ? {}
          : { bufferView: copy(asset, accessor.bufferView) }),
        ...(accessor.sparse && {
          sparse: {
            count: accessor.sparse.count,
            indices: {
              ...accessor.sparse.indices,
              bufferView: copy(asset, accessor.sparse.indices.bufferView),
            },
            values: { bufferView: copy(asset, accessor.sparse.values.bufferView) },
          },
        }),
      });
    }
    for (const node of asset.nodes)
      file.nodes.push({
        ...node,
        ...(node.children && { children: moved(node.children, nodes) }),
        ...(node.mesh === undefined ? {} : { mesh: node.mesh + meshes }),
        ...(node.skin === undefined ? {} : { skin: node.skin + skins }),
        ...(node.camera === undefined ? {} : { camera: node.camera + cameras }),
        ...(node.extensions?.KHR_lights_punctual && {
          extensions: { KHR_lights_punctual: { light: node.extensions.KHR_lights_punctual.light + lights } },
        }),
      });
    for (const primitives of asset.meshes)
      file.meshes.push(primitives.map((primitive) => ({
        ...primitive,
        attributes: attributes(primitive.attributes),
        material: primitive.material + materials,
        ...(primitive.indices === undefined ? {} : { indices: primitive.indices + accessors }),
        ...(primitive.targets && { targets: primitive.targets.map(attributes) }),
      })));
    file.meshNames.push(...asset.meshNames);
    for (const skin of asset.skins)
      file.skins.push({
        ...skin,
        skeleton: skin.skeleton + nodes,
        joints: moved(skin.joints, nodes),
        inverseBindMatrices: skin.inverseBindMatrices + accessors,
      });
    for (const material of asset.materials)
      file.materials.push(retexture(material, textures));
    for (const texture of asset.textures)
      file.textures.push({
        ...texture,
        ...(texture.source === undefined ? {} : { source: pictures[texture.source]! }),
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
      accessors: (index) => index + accessors,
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
      for (const channel of item.channels)
        animation.channels.push({
          sampler: channel.sampler + keys,
          target: "node" in channel.target
            ? { ...channel.target, node: channel.target.node + nodes }
            : point(place(channel.target.extensions.KHR_animation_pointer.pointer)),
        });
      for (const sampler of item.samplers)
        animation.samplers.push({
          ...sampler,
          input: sampler.input + accessors,
          output: sampler.output + accessors,
        });
    }
    holders.push({
      name: name("node", title),
      ...(asset.roots.length ? { children: moved(asset.roots, nodes) } : {}),
      extensions: { KHR_node_visibility: { visible: shown?.[0] === 0 } },
    });
    file.required.add("KHR_node_visibility");
    return place;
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
      return row.component === component && view.byteLength === byteLength && view.target === target;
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

  /** Write the times of one shot on the clock of the file, still in strict order. */
  function delay(times: ArrayLike<number>, lead: number): number {
    const late: Float32Array = new Float32Array(times.length);
    const bits: Uint32Array = new Uint32Array(late.buffer);
    for (let i: number = 0; i < late.length; ++i) {
      const second: number = lead + times[i]!;
      late[i] = second;
      // Far from zero two close keys can round to one number. The next one follows it.
      if (i > 0 && late[i]! <= late[i - 1]!) bits[i] = bits[i - 1]! + 1;
      const error: number = Math.abs(late[i]! - second);
      if (error > drift.seconds) drift = { seconds: error, at: second };
    }
    const index: number = appendGltfAnimationStream(
      file.buffer,
      late,
      "SCALAR",
      true,
    );
    full ||= index < 0;
    return index;
  }

  /** Switch the node of a shot on and off, unless it stays as it is at second zero. */
  function show(node: number, shown: IGltfJoinedShot["shown"]): void {
    if (shown === null || shown[0] >= shown[1]) return;
    const [first, last] = shown;
    const switches: [number, number][] = [[0, first === 0 ? 1 : 0]];
    if (first > 0) switches.push([first, 1]);
    if (last < end) switches.push([last, 0]);
    if (switches.length === 1) return;
    const input: number = delay(
      switches.map(([second]): number => second),
      0,
    );
    const output: number = file.buffer.accessors.length;
    file.buffer.accessors.push({
      bufferView: put(
        Uint8Array.from(switches, ([, on]): number => on),
        5121,
        switches.length,
      ),
      componentType: 5121,
      type: "SCALAR",
      count: switches.length,
    });
    animation.channels.push({
      sampler: animation.samplers.length,
      target: point(`/nodes/${node}/extensions/KHR_node_visibility/visible`),
    });
    animation.samplers.push({ input, output, interpolation: "STEP" });
    file.required.add("KHR_animation_pointer");
  }
}

/** The table and the index at the head of an address. */
const TABLE: RegExp = /^\/(animations\/0\/channels|extensions\/KHR_lights_punctual\/lights|\w+)\/(\d+)/u;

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

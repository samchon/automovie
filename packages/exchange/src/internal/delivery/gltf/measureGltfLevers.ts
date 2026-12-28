import type { IAutoMovieNodeChannel } from "@automovie/interface";

import { farthestPoint } from "../reduction/farthestPoint";
import type { IGltfAsset } from "./IGltfAsset";
import type { IGltfDrawn } from "./IGltfDrawn";
import type { IGltfGeometry } from "./IGltfGeometry";
import type { IGltfLevers } from "./IGltfLevers";
import type { IGltfNode } from "./IGltfNode";
import { measureLength3 } from "./measureLength3";

/**
 * Measure how far an error of the sampled channels carries the drawn surfaces.
 *
 * An error of a turning frame moves a point by that angle times its distance, and the
 * errors along a chain add up. The distance never exceeds the length of the chain between
 * them, whatever the joints are turned to, so the rest pose answers for every pose whose
 * links keep their length. A vertex that several joints move lies between their places and
 * counts for each of them.
 *
 * @param moving The sampled channels, each on a node of the asset.
 */
export function measureGltfLevers(
  asset: IGltfAsset,
  drawn: readonly IGltfDrawn[],
  moving: readonly {
    readonly node: number;
    readonly path: IAutoMovieNodeChannel["path"];
  }[],
): IGltfLevers {
  const levers: IGltfLevers = {
    translation: 0,
    rotation: 0,
    scale: 0,
    weights: 0,
  };
  const moved: Map<number, Set<IAutoMovieNodeChannel["path"]>> = new Map();
  for (const { node, path } of moving) {
    const paths: Set<IAutoMovieNodeChannel["path"]> = moved.get(node) ??
      new Set();
    paths.add(path);
    moved.set(node, paths);
  }
  if (moved.size === 0) return levers;

  const frames: IFrame[] = [];
  const stack: [number, IFrame][] = asset.roots.map(
    (root: number): [number, IFrame] => [root, ORIGIN],
  );
  while (stack.length) {
    const [index, parent]: [number, IFrame] = stack.pop()!;
    const frame: IFrame = place(asset.nodes[index]!, parent, moved.get(index));
    frames[index] = frame;
    for (const child of asset.nodes[index]!.children ?? [])
      stack.push([child, frame]);
  }

  // The copies of a surface share its streams, and those of one skin its binds.
  const reaches: Map<IGltfGeometry, number> = new Map();
  const swings: Map<IGltfGeometry, number> = new Map();
  const palettes: Map<IGltfGeometry, Map<Float32Array, Float64Array>> = new Map();
  for (const { node, geometry, skin } of drawn) {
    let scale: number = frames[node]!.scale;
    if (skin === undefined)
      carry(
        frames[node]!,
        once(reaches, geometry, (): number => farthestPoint(geometry.positions)),
      );
    else {
      const radii: Float64Array = once(
        once(palettes, geometry, (): Map<Float32Array, Float64Array> => new Map()),
        skin.inverse,
        (): Float64Array => palette(geometry, skin.inverse, skin.joints.length),
      );
      for (let slot: number = 0; slot < skin.joints.length; ++slot) {
        if (radii[slot]! < 0) continue;
        const joint: number = skin.joints[slot]!;
        scale = Math.max(scale, frames[joint]!.scale);
        carry(frames[joint]!, radii[slot]!);
      }
    }
    if (moved.get(node)?.has("weights"))
      levers.weights = Math.max(
        levers.weights,
        scale * once(swings, geometry, (): number => morphed(geometry)),
      );
  }
  return levers;

  /** Count a point at a distance from its frame for every moving frame above it. */
  function carry(frame: IFrame, radius: number): void {
    const end: number = frame.depth + radius * frame.scale;
    levers.translation = Math.max(levers.translation, frame.shifts);
    levers.rotation =
      Math.max(levers.rotation, frame.turns * end - frame.turned);
    levers.scale = Math.max(levers.scale, frame.sizes * end - frame.sized);
  }
}

/** The value of a key, calculated at its first use. */
function once<Key, Value>(
  known: Map<Key, Value>,
  key: Key,
  calculate: () => Value,
): Value {
  const found: Value | undefined = known.get(key);
  if (found !== undefined) return found;
  const value: Value = calculate();
  known.set(key, value);
  return value;
}

/** One frame of a chain with the sums that a point beyond it needs. */
interface IFrame {
  /** Metres along the chain from its first frame. */
  readonly depth: number;
  /** Greatest ratio of a length in this frame to one in the scene. */
  readonly scale: number;
  /** Metres that the surface moves for one metre in each sampled translation. */
  readonly shifts: number;
  /** Number of sampled rotations. */
  readonly turns: number;
  /** Sum of the depths of these. */
  readonly turned: number;
  /** Sum of the inverse ratios of the sampled scales. */
  readonly sizes: number;
  /** The same sum, each term times its depth. */
  readonly sized: number;
}

const ORIGIN: IFrame = {
  depth: 0,
  scale: 1,
  shifts: 0,
  turns: 0,
  turned: 0,
  sizes: 0,
  sized: 0,
};

function place(
  { matrix: m, translation: t, scale: s }: IGltfNode,
  parent: IFrame,
  moved: ReadonlySet<IAutoMovieNodeChannel["path"]> | undefined,
): IFrame {
  const link: number = m
    ? measureLength3(m[12]!, m[13]!, m[14]!)
    : t
      ? measureLength3(t[0]!, t[1]!, t[2]!)
      : 0;
  const ratio: number = m
    ? Math.max(
        measureLength3(m[0]!, m[1]!, m[2]!),
        measureLength3(m[4]!, m[5]!, m[6]!),
        measureLength3(m[8]!, m[9]!, m[10]!),
      )
    : s
      ? Math.max(Math.abs(s[0]!), Math.abs(s[1]!), Math.abs(s[2]!))
      : 1;
  const depth: number = parent.depth + link * parent.scale;
  const turns: number = moved?.has("rotation") ? 1 : 0;
  // A node that rests at zero is hidden, and its size has no ratio to err by.
  const size: number = moved?.has("scale") && ratio > 0 ? 1 / ratio : 0;
  return {
    depth,
    scale: parent.scale * ratio,
    shifts: parent.shifts + (moved?.has("translation") ? parent.scale : 0),
    turns: parent.turns + turns,
    turned: parent.turned + turns * depth,
    sizes: parent.sizes + size,
    sized: parent.sized + size * depth,
  };
}

/** Distance from each joint to the farthest vertex it moves, or -1 where it moves none. */
function palette(
  { positions, influences }: IGltfGeometry,
  inverse: Float32Array,
  count: number,
): Float64Array {
  const radii: Float64Array = new Float64Array(count).fill(-1);
  const { indices, weights } = influences!;
  const bankCount: number = indices.length;
  const vertexCount: number = Math.floor(positions.length / 3);
  for (let vertex: number = 0; vertex < vertexCount; ++vertex) {
    const base: number = 4 * vertex;
    let loaded: boolean = false;
    let x: number = 0;
    let y: number = 0;
    let z: number = 0;
    for (let bank: number = 0; bank < bankCount; ++bank) {
      const slots: ArrayLike<number> = indices[bank]!;
      const bankWeights: ArrayLike<number> = weights[bank]!;
      const end: number = Math.min(base + 4, slots.length);
      for (let i: number = base; i < end; ++i) {
        if (bankWeights[i]! <= 0) continue;
        if (!loaded) {
          const v: number = 3 * vertex;
          x = positions[v]!;
          y = positions[v + 1]!;
          z = positions[v + 2]!;
          loaded = true;
        }
        const slot: number = slots[i]!;
        const m: number = 16 * slot;
        const distance: number = measureLength3(
          inverse[m]! * x + inverse[m + 4]! * y + inverse[m + 8]! * z + inverse[m + 12]!,
          inverse[m + 1]! * x + inverse[m + 5]! * y + inverse[m + 9]! * z + inverse[m + 13]!,
          inverse[m + 2]! * x + inverse[m + 6]! * y + inverse[m + 10]! * z + inverse[m + 14]!,
        );
        radii[slot] = Math.max(radii[slot]!, distance);
      }
    }
  }
  return radii;
}

/** Metres that a vertex moves at most when each morph weight changes by one. */
function morphed({ source, positions, morphs }: IGltfGeometry): number {
  const sums: Float64Array = new Float64Array(positions.length / 3);
  let largest: number = 0;
  const targets = source.targets;
  if (targets !== undefined)
    for (let slot: number = 0; slot < targets.length; ++slot) {
      if (morphs?.lost.has(slot)) continue;
      const { indices, positions: delta } = targets[slot]!;
      for (let i: number = 0; 3 * i < delta.length; ++i) {
        const vertex: number = indices?.[i] ?? i;
        sums[vertex] =
          sums[vertex]! + measureLength3(delta[3 * i]!, delta[3 * i + 1]!, delta[3 * i + 2]!);
        largest = Math.max(largest, sums[vertex]!);
      }
    }
  return largest;
}

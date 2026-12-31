import type {
  IAutoMovieMesh,
  IAutoMovieMeshMorphTarget,
  IAutoMovieModelOutputScale,
  IAutoMovieShapeWeight,
} from "@automovie/interface";

import { deriveAreaWeightedNormals32 } from "../primitive-meshing/deriveAreaWeightedNormals32";
import { skinScaleTarget } from "./skinScaleTarget";

/**
 * Apply just this part's scale outputs, already grouped in declaration order.
 *
 * Axes whose channels give them the same weight at every pose form one group. The axes that
 * nothing scales form a group too. A scale of a group by `1 + w` turns a normal `n` to the
 * direction of `n + w m`, where `m` is `n` without its components along the group. So `m` is the
 * target of the group. It lies on the first axis of the group, and the others move the normal by
 * nothing. With one or two groups these targets add up to the direction.
 *
 * With three groups the component of the direction along one axis is `n (1 + v) (1 + w)`, where
 * `v` and `w` are the weights of the other two. The targets of the groups add up to
 * `n (1 + v + w)`. The rest `n v w` is a sum over pairs of channels, so each pair that adds to it
 * gets one more target. That target moves no place, and its weight is the product of the values of
 * the two channels.
 *
 * @param axes The factor of each channel that scales an axis.
 */
export function withScaleTargets(
  id: string,
  mesh: IAutoMovieMesh,
  axes: ReadonlyMap<Axis, ReadonlyMap<string, number>>,
): IAutoMovieMesh {
  const positions: Float32Array = Float32Array.from(mesh.positions);
  const normals: ArrayLike<number> = mesh.normals ??
    deriveAreaWeightedNormals32(positions, mesh.indices);
  const groups: { readonly factors: ReadonlyMap<string, number>; readonly axes: Axis[] }[] = [];
  for (const axis of new Set([...axes.keys(), ...AXES])) {
    const factors: ReadonlyMap<string, number> = axes.get(axis) ?? new Map();
    const group = groups.find((one) => sameFactors(one.factors, factors));
    if (group) group.axes.push(axis);
    else groups.push({ factors, axes: [axis] });
  }
  const turned: ReadonlyMap<Axis, Float32Array> = new Map(
    groups.map((group) => [group.axes[0]!, without(normals, group.axes)] as const),
  );
  const made: readonly IAutoMovieMeshMorphTarget[] = [...axes.keys()].map(
    (axis): IAutoMovieMeshMorphTarget => ({
      name: skinScaleTarget({ part: id, axis }),
      positions: along(positions, axis),
      normals: turned.get(axis) ?? new Float32Array(normals.length),
    }),
  );
  const products: readonly IAutoMovieMeshMorphTarget[] =
    groups.length === AXES.length ? productTargets(id, normals, axes) : [];
  return { ...mesh, targets: [...(mesh.targets ?? []), ...made, ...products] };
}

type Axis = IAutoMovieModelOutputScale["axis"];

const AXES: readonly Axis[] = ["x", "y", "z"];

const OFFSETS: Readonly<Record<Axis, number>> = { x: 0, y: 1, z: 2 };

/**
 * The greatest value that a product target follows. As a power of two it lets the span from zero
 * return each value exactly. The span below minus one rounds by less than 2^-24, which is the
 * rounding of a stored normal.
 */
const LARGEST_VALUE: number = 1 << 26;

/** One target for each pair of channels whose product turns the normal. */
function productTargets(
  id: string,
  normals: ArrayLike<number>,
  axes: ReadonlyMap<Axis, ReadonlyMap<string, number>>,
): readonly IAutoMovieMeshMorphTarget[] {
  const channels: readonly string[] = [
    ...new Set([...axes.values()].flatMap((factors) => [...factors.keys()])),
  ];
  const factorOf = (axis: number, channel: string): number =>
    axes.get(AXES[axis]!)?.get(channel) ?? 0;
  return channels.flatMap((one, first) =>
    channels.slice(first).flatMap((other): readonly IAutoMovieMeshMorphTarget[] => {
      const shares: readonly number[] = AXES.map((_, axis) => {
        const next: number = (axis + 1) % 3;
        const last: number = (axis + 2) % 3;
        const product: number = factorOf(next, one) * factorOf(last, other);
        return one === other ? product : product + factorOf(next, other) * factorOf(last, one);
      });
      if (shares.every((share) => share === 0)) return [];
      return [{
        name: `#scale ${id} ${JSON.stringify([one, other])}`,
        positions: new Float32Array(normals.length),
        normals: Float32Array.from(normals, (value, at) => value * shares[at % 3]!),
        weight: { factors: [valueOf(one), valueOf(other)] },
      }];
    }),
  );
}

/** The value of a channel as a factor of a weight. */
function valueOf(channel: string): IAutoMovieShapeWeight.IFactor {
  const values: readonly number[] = [-LARGEST_VALUE, -1, 0, LARGEST_VALUE];
  return {
    coordinate: { of: channel },
    curve: { points: values.map((value) => ({ source: value, output: value })) },
  };
}

/** Whether two axes take the same weight from any values of the channels. */
function sameFactors(
  one: ReadonlyMap<string, number>,
  other: ReadonlyMap<string, number>,
): boolean {
  for (const channel of new Set([...one.keys(), ...other.keys()]))
    if ((one.get(channel) ?? 0) !== (other.get(channel) ?? 0)) return false;
  return true;
}

/** The part of each vector that lies along an axis. */
function along(vectors: ArrayLike<number>, axis: Axis): Float32Array {
  const out: Float32Array = new Float32Array(vectors.length);
  for (let at: number = OFFSETS[axis]; at < out.length; at += 3)
    out[at] = vectors[at]!;
  return out;
}

/** Each vector without its components along some axes. */
function without(vectors: ArrayLike<number>, axes: readonly Axis[]): Float32Array {
  const out: Float32Array = Float32Array.from(vectors);
  for (const axis of axes)
    for (let at: number = OFFSETS[axis]; at < out.length; at += 3) out[at] = 0;
  return out;
}

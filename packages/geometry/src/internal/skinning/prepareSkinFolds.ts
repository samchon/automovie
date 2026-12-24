import type {
  IAutoMovieHelperBone,
  IAutoMovieHelperPose,
  IAutoMovieMesh,
  IAutoMovieMeshSkin,
  IAutoMovieMeshSkinCorrectives,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import { inverse, multiply, rotateVector } from "../rotation/quaternion";
import { smoothstep } from "../unit-step/smoothstep";
import { prepareSkinEvaluation } from "./prepareSkinEvaluation";
import { restoreSkinOffset } from "./restoreSkinOffset";

/**
 * Prepare the fairing of a skin's folds as rest displacements.
 *
 * A fold's share is the product of one bell per axis, whole up to `PLATEAU` of
 * the radius. Each pass is a Jacobi step of the umbrella operator on the mesh
 * welded by position, so a texture seam stays closed.
 *
 * The skin is blended by its joints after its corrective displacements, so the
 * change of a posed vertex goes back through its own blend into them.
 *
 * @returns The evaluator. It adds the fairing at one pose to the pose's
 *   corrective displacements.
 * @reference Humanoit ab8ca9cfab (MIT), `src/body/creases.js`, `makeFairing`:
 *   the bells, the largest share of overlapping folds, the setting in by angle
 *   and the passes. The source evens the shoulder at rest too. Here every fold
 *   sets in with its bend, so the rest skin keeps its own shape.
 */
export function prepareSkinFolds(
  mesh: IAutoMovieMesh,
  folds: IAutoMovieMeshSkinCorrectives.IFolds,
  rest: readonly IAutoMovieResolvedBone[],
  helpers?: readonly IAutoMovieHelperBone[],
): (
  posed: readonly IAutoMovieResolvedBone[],
  offsets: Float64Array,
  helperPoses?: readonly IAutoMovieHelperPose[],
) => void {
  const { places, passes }: typeof folds = folds;
  const directions: IAutoMovieVector3[][] = places.map(
    ({ swings }: IAutoMovieMeshSkinCorrectives.IFold): IAutoMovieVector3[] =>
      swings.map((swing) => directionOf(rest, swing)),
  );
  const positions: ArrayLike<number> = mesh.positions;
  const skin: IAutoMovieMeshSkin = mesh.skin!;

  // The place of largest share at each vertex the network can move.
  const share: Float64Array = new Float64Array(positions.length / 3);
  const owner: Int32Array = new Int32Array(share.length);
  const { moved }: IAutoMovieMeshSkinCorrectives = skin.correctives!;
  for (let i: number = 0; i < moved.length; ++i) {
    const v: number = moved[i]!;
    places.forEach(
      (
        { center, radius, share: whole }: IAutoMovieMeshSkinCorrectives.IFold,
        k,
      ) => {
        const s: number =
          whole *
          bell((positions[3 * v]! - center.x) / radius.x) *
          bell((positions[3 * v + 1]! - center.y) / radius.y) *
          bell((positions[3 * v + 2]! - center.z) / radius.z);
        if (s <= share[v]!) return;
        share[v] = s;
        owner[v] = k;
      },
    );
  }

  // One node per position of a fold or next to one, the folds' first and by
  // place. Every vertex at a node's position is one of its copies.
  const indices: ArrayLike<number> = mesh.indices ?? [];
  const near: Uint8Array = new Uint8Array(share.length);
  for (let t: number = 0; t < indices.length; t += 3) {
    const [a, b, c]: readonly [number, number, number] = [
      indices[t]!,
      indices[t + 1]!,
      indices[t + 2]!,
    ];
    if (share[a] !== 0 || share[b] !== 0 || share[c] !== 0)
      for (const v of [a, b, c]) near[v] = 1;
  }
  /** One near vertex at each position of a near one. */
  const spots: number[] = [];
  /** The last position with a sum of coordinates, and the one before it with the same. */
  const last: Map<number, number> = new Map();
  const before: number[] = [];
  near.forEach((listed: number, v: number): void => {
    if (listed === 0 || find(v) !== undefined) return;
    const sum: number = sumOf(v);
    before.push(last.get(sum) ?? -1);
    last.set(sum, spots.push(v) - 1);
  });
  /** Every vertex at each position. */
  const found: number[][] = spots.map((): number[] => []);
  for (let v: number = 0; v < near.length; ++v) {
    const at: number | undefined = find(v);
    if (at !== undefined) found[at]!.push(v);
  }
  const nodes: number[][] = [];
  /** The node of each position, or -1. */
  const node: Int32Array = new Int32Array(found.length).fill(-1);
  const spans: number[] = [0];
  places.forEach((_, k: number): void => {
    found.forEach((copies: number[], at: number): void => {
      if (copies.every((v) => share[v] !== 0) && owner[copies[0]!] === k)
        node[at] = nodes.push(copies) - 1;
    });
    spans.push(nodes.length);
  });
  const count: number = nodes.length;
  const rings: Set<number>[] = nodes.map(() => new Set());
  for (let t: number = 0; t < indices.length; t += 3) {
    if (
      share[indices[t]!] === 0 &&
      share[indices[t + 1]!] === 0 &&
      share[indices[t + 2]!] === 0
    )
      continue;
    const corners: number[] = [0, 1, 2].map((k): number => {
      const at: number = find(indices[t + k]!)!;
      // One next to the folds is listed after theirs.
      if (node[at] === -1) node[at] = nodes.push(found[at]!) - 1;
      return node[at]!;
    });
    corners.forEach((i, k) => {
      if (i >= count) return;
      rings[i]!.add(corners[(k + 1) % 3]!);
      rings[i]!.add(corners[(k + 2) % 3]!);
    });
  }
  const starts: Int32Array = new Int32Array(count + 1);
  rings.forEach((ring, i) => {
    starts[i + 1] = starts[i]! + ring.size;
  });
  const columns: Int32Array = Int32Array.from(
    rings.flatMap((ring): number[] => [...ring]),
  );
  const shares: Float64Array = Float64Array.from(
    { length: count },
    (_, i): number => share[nodes[i]![0]!]!,
  );

  const stride: number = skin.influences ?? 4;
  const sources: number[] = nodes.map((copies) => copies[0]!);
  const evaluate: ReturnType<typeof prepareSkinEvaluation> = prepareSkinEvaluation(
    {
      positions: sources.flatMap((v) =>
        [0, 1, 2].map((k) => positions[3 * v + k]!),
      ),
      normals: null,
      uvs: null,
      indices: null,
      skin: {
        ...skin,
        correctives: undefined,
        boneIndices: sources.flatMap((v) => row(skin.boneIndices, v)),
        weights: sources.flatMap((v) => row(skin.weights, v)),
      },
    },
    rest,
    helpers,
  );
  const shift: Float64Array = new Float64Array(3 * sources.length);
  const blended: Float64Array = new Float64Array(shift.length);
  const points: Float64Array = new Float64Array(shift.length);
  const next: Float64Array = new Float64Array(3 * count);
  const matrices: Float64Array = new Float64Array(9 * count);

  return (posed, offsets, helperPoses): void => {
    const gains: number[] = places.map(
      ({ swings, from, to }: IAutoMovieMeshSkinCorrectives.IFold, k): number =>
        smoothstep(
          Math.min(1, Math.max(0, (Math.max(
            ...swings.map((swing, i): number =>
              angleBetween(directionOf(posed, swing), directions[k]![i]!)),
          ) - from) / (to - from))),
        ),
    );
    if (gains.every((gain) => gain === 0)) return;
    sources.forEach((v, i) => {
      for (let k: number = 0; k < 3; ++k)
        shift[3 * i + k] = offsets[3 * v + k]!;
    });
    // The folds' nodes come first, so the matrices end with them.
    evaluate(posed, helperPoses, undefined, shift)(
      undefined,
      matrices,
      blended,
    );
    points.set(blended);
    for (let pass: number = 0; pass < passes; ++pass) {
      gains.forEach((gain, k) => {
        if (gain !== 0) relax(spans[k]!, spans[k + 1]!, gain);
      });
      gains.forEach((gain, k) => {
        if (gain === 0) return;
        const [low, high]: number[] = [3 * spans[k]!, 3 * spans[k + 1]!];
        points.set(next.subarray(low, high), low);
      });
    }
    gains.forEach((gain, k) => {
      if (gain !== 0)
        for (let i: number = spans[k]!; i < spans[k + 1]!; ++i)
          restore(i, offsets);
    });
  };

  /** One pass over some nodes, into `next`. */
  function relax(low: number, high: number, gain: number): void {
    for (let i: number = low; i < high; ++i) {
      let x: number = 0;
      let y: number = 0;
      let z: number = 0;
      const end: number = starts[i + 1]!;
      for (let k: number = starts[i]!; k < end; ++k) {
        const at: number = 3 * columns[k]!;
        x += points[at]!;
        y += points[at + 1]!;
        z += points[at + 2]!;
      }
      const s: number = gain * shares[i]!;
      const each: number = s / (end - starts[i]!);
      const o: number = 3 * i;
      next[o] = (1 - s) * points[o]! + each * x;
      next[o + 1] = (1 - s) * points[o + 1]! + each * y;
      next[o + 2] = (1 - s) * points[o + 2]! + each * z;
    }
  }

  /** Add a node's posed change, taken back through its blend, to its copies. */
  function restore(i: number, offsets: Float64Array): void {
    const o: number = 3 * i;
    const x: number = points[o]! - blended[o]!;
    const y: number = points[o + 1]! - blended[o + 1]!;
    const z: number = points[o + 2]! - blended[o + 2]!;
    for (const copy of nodes[i]!)
      restoreSkinOffset(matrices, 9 * i, x, y, z, offsets, 3 * copy);
  }

  /** The place in `spots` of a vertex's position. */
  function find(v: number): number | undefined {
    for (
      let at: number | undefined = last.get(sumOf(v));
      at !== undefined && at !== -1;
      at = before[at]
    ) {
      const one: number = spots[at]!;
      if (
        positions[3 * one] === positions[3 * v] &&
        positions[3 * one + 1] === positions[3 * v + 1] &&
        positions[3 * one + 2] === positions[3 * v + 2]
      )
        return at;
    }
    return undefined;
  }

  /** A number that equal positions share and few others do. */
  function sumOf(v: number): number {
    return positions[3 *
      v]! +
      Math.E * positions[3 * v +
      1]! +
      Math.PI * positions[3 * v +
      2]!;
  }

  function row(values: ArrayLike<number>, v: number): number[] {
    return Array.from(
      { length: stride },
      (_, k): number => values[stride * v + k]!,
    );
  }
}

/** Relative distance from a fold's middle up to which its share is whole. */
const PLATEAU: number = 0.38;

function bell(distance: number): number {
  return smoothstep(
    Math.min(1, Math.max(0, (1 - Math.abs(distance)) / (1 - PLATEAU))),
  );
}

/** A bone's axis in its parent's frame. */
function directionOf(
  bones: readonly IAutoMovieResolvedBone[],
  { bone, parent, axis }: IAutoMovieMeshSkinCorrectives.ISwing,
): IAutoMovieVector3 {
  const [turn, frame]: IAutoMovieQuaternion[] = [bone, parent].map((name) => {
    const found: IAutoMovieResolvedBone | undefined = bones.find(
      (entry): boolean => entry.bone === name,
    );
    if (found === undefined)
      throw new Error(`A skin's folds read "${name}", which the pose lacks.`);
    return found.worldRotation;
  });
  return rotateVector(multiply(inverse(frame!), turn!), axis);
}

/** Angle between two directions of the same length. */
function angleBetween(a: IAutoMovieVector3, b: IAutoMovieVector3): number {
  return (
    2 *
    Math.atan2(
      Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z),
      Math.hypot(a.x + b.x, a.y + b.y, a.z + b.z),
    )
  );
}

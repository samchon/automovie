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
 * A fold's share is the product of one bell per axis, whole up to the
 * plateau of its radius. Each pass is a Jacobi step of the umbrella operator on the mesh
 * welded by position, so a texture seam stays closed. A place inside several
 * folds follows the one that works it most in the pose, for the passes of that
 * one.
 *
 * The skin is blended by its joints after its rest displacements, so the
 * change of a posed vertex goes back through its own blend into them.
 *
 * @returns The evaluator. It adds the fairing at one pose to displacements that
 *   are zero.
 * @reference Humanoit ab8ca9cfab (MIT), `src/body/creases.js`, `makeFairing`:
 *   the bells, the largest share of overlapping folds, the setting in by angle
 *   and the passes. The source takes the largest share before the pose, and
 *   evens the shoulder at rest too. Here every fold sets in with its bend, so
 *   the rest skin keeps its own shape.
 */
export function prepareSkinFolds(
  mesh: IAutoMovieMesh,
  { folds, moved }: IAutoMovieMeshSkinCorrectives,
  rest: readonly IAutoMovieResolvedBone[],
  helpers?: readonly IAutoMovieHelperBone[],
): (
  posed: readonly IAutoMovieResolvedBone[],
  offsets: Float64Array,
  helperPoses?: readonly IAutoMovieHelperPose[],
) => void {
  const directions: IAutoMovieVector3[][] = folds.map(
    ({ swings }: IAutoMovieMeshSkinCorrectives.IFold): IAutoMovieVector3[] =>
      swings.map((swing) => directionOf(rest, swing)),
  );
  const positions: ArrayLike<number> = mesh.positions;
  const skin: IAutoMovieMeshSkin = mesh.skin!;

  // Each vertex's folds with its share in them, and its largest share.
  const share: Float64Array = new Float64Array(positions.length / 3);
  const within: Map<number, [fold: number, share: number][]> = new Map();
  for (let i: number = 0; i < moved.length; ++i) {
    const v: number = moved[i]!;
    const own: [number, number][] = [];
    folds.forEach(
      (
        { center, radius, plateau, share: whole }: IAutoMovieMeshSkinCorrectives.IFold,
        k,
      ) => {
        const s: number =
          whole *
          bell((positions[3 * v]! - center.x) / radius.x, plateau) *
          bell((positions[3 * v + 1]! - center.y) / radius.y, plateau) *
          bell((positions[3 * v + 2]! - center.z) / radius.z, plateau);
        if (s <= 0) return;
        own.push([k, s]);
        share[v] = Math.max(share[v]!, s);
      },
    );
    if (own.length > 0) within.set(v, own);
  }

  // One node per position of a fold or next to one, the folds' first. Every
  // vertex at a node's position is one of its copies.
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
  found.forEach((copies: number[], at: number): void => {
    if (copies.every((v) => share[v] !== 0)) node[at] = nodes.push(copies) - 1;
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
  /** The folds of each node, with its share in them. */
  const works: [number, number][][] = nodes
    .slice(0, count)
    .map(([first]) => within.get(first!)!);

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
  const blended: Float64Array = new Float64Array(3 * sources.length);
  const points: Float64Array = new Float64Array(blended.length);
  const next: Float64Array = new Float64Array(3 * count);
  const matrices: Float64Array = new Float64Array(9 * count);
  /** What each node takes of the way in the pose, and for how many passes. */
  const shares: Float64Array = new Float64Array(count);
  const turns: Uint32Array = new Uint32Array(count);

  return (posed, offsets, helperPoses): void => {
    const gains: number[] = folds.map(
      ({ swings, from, to }: IAutoMovieMeshSkinCorrectives.IFold, k): number =>
        smoothstep(
          Math.min(1, Math.max(0, (Math.max(
            ...swings.map((swing, i): number =>
              bendOf(directionOf(posed, swing), directions[k]![i]!, swing.toward)),
          ) - from) / (to - from))),
        ),
    );
    if (gains.every((gain) => gain === 0)) return;
    let most: number = 0;
    works.forEach((own, i): void => {
      shares[i] = 0;
      turns[i] = 0;
      for (const [k, s] of own) {
        if (gains[k]! * s <= shares[i]!) continue;
        shares[i] = gains[k]! * s;
        turns[i] = folds[k]!.passes;
      }
      most = Math.max(most, turns[i]!);
    });
    // The folds' nodes come first, so the matrices end with them.
    evaluate(posed, helperPoses)(undefined, matrices, blended);
    points.set(blended);
    for (let pass: number = 0; pass < most; ++pass) {
      for (let i: number = 0; i < count; ++i) if (turns[i]! > pass) relax(i);
      for (let i: number = 0; i < count; ++i)
        if (turns[i]! > pass)
          for (let o: number = 3 * i; o < 3 * i + 3; ++o) points[o] = next[o]!;
    }
    for (let i: number = 0; i < count; ++i)
      if (turns[i] !== 0) restore(i, offsets);
  };

  /** One pass over a node, into `next`. */
  function relax(i: number): void {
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
    const s: number = shares[i]!;
    const each: number = s / (end - starts[i]!);
    const o: number = 3 * i;
    next[o] = (1 - s) * points[o]! + each * x;
    next[o + 1] = (1 - s) * points[o + 1]! + each * y;
    next[o + 2] = (1 - s) * points[o + 2]! + each * z;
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

/** The share at a relative distance from a fold's middle, whole up to the plateau. */
function bell(distance: number, plateau: number): number {
  return smoothstep(
    Math.min(1, Math.max(0, (1 - Math.abs(distance)) / (1 - plateau))),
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

/** How far a direction has bent from its rest towards one side, radians. */
function bendOf(
  now: IAutoMovieVector3,
  rest: IAutoMovieVector3,
  toward: IAutoMovieVector3,
): number {
  const angle: number =
    2 *
    Math.atan2(
      Math.hypot(now.x - rest.x, now.y - rest.y, now.z - rest.z),
      Math.hypot(now.x + rest.x, now.y + rest.y, now.z + rest.z),
    );
  const along: number = now.x * rest.x + now.y * rest.y + now.z * rest.z;
  const [x, y, z]: readonly [number, number, number] = [
    now.x - along * rest.x,
    now.y - along * rest.y,
    now.z - along * rest.z,
  ];
  const across: number = Math.hypot(x, y, z);
  return across === 0
    ? 0
    : (angle * Math.max(0, x * toward.x + y * toward.y + z * toward.z)) /
      across;
}

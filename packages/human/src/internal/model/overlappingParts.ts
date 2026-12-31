import {
  AutoMovieGeometrySeparationOperations,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMoviePhysicalShape,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Find the parts of a body that lie in each other though no joint links them.
 *
 * Two parts are named when they overlap at rest. With turns, two parts that have one part
 * between them, such as a forearm and the thumb beyond its hand, are also named when they
 * overlap in more than half of the sampled turns of the two joints. The turns are samples, so
 * an overlap between them is not found.
 *
 * @param parts The parts, in any order. One whose chain of parents reaches no root has no place
 *   at rest and is in no pair.
 * @param turns Sampled turns of the joint that carries a part, from its rest. Absent, only the rest is read.
 * @reference The method of a disabled collision matrix, as in MoveIt 2 and cuRobo.
 */
export function overlappingParts(
  parts: readonly overlappingParts.IPart[],
  turns?: (bone: string) => readonly IAutoMovieQuaternion[],
): readonly overlappingParts.IOverlap[] {
  const bones: readonly string[] = parts.map(({ bone }) => bone);
  const parents: readonly number[] = parts.map(({ parent }) =>
    parent === null ? -1 : bones.indexOf(parent),
  );
  const children: readonly number[][] = parts.map((): number[] => []);
  // Every part behind the one that carries it, whatever order they are given in.
  const order: number[] = [];
  for (const [index, parent] of parents.entries())
    (parent < 0 ? order : children[parent]!).push(index);
  const depths: number[] = new Array<number>(parts.length);
  for (const index of order) {
    const parent: number = parents[index]!;
    depths[index] = parent < 0 ? 0 : depths[parent]! + 1;
    order.push(...children[index]!);
  }
  const joints: readonly { parent: string; child: string }[] = parts.flatMap(
    ({ bone, parent }) => (parent === null ? [] : [{ parent, child: bone }]),
  );
  const found: overlappingParts.IOverlap[] = [];

  const all = pairsOf((): boolean => true);
  const still: readonly Float64Array[] = [placed((): null => null)];
  const out = AutoMovieGeometrySeparationOperations.createSeparation();
  for (const pair of all.near(still, 0)) {
    const { first, second } = all.pairs[pair]!;
    all.read(pair, still, out);
    found.push({
      a: first.bone,
      b: second.bone,
      joints: jointsBetween(first.index, second.index),
      depth: -out.distance,
      share: null,
    });
  }

  if (turns === undefined) return found;
  const known: ReadonlySet<string> = new Set(
    found.map(({ a, b }) => `${a}/${b}`),
  );
  const inLine = pairsOf((first, second) =>
    (parents[parents[second]!] === first || parents[parents[first]!] === second) &&
    !known.has(`${bones[first]}/${bones[second]}`),
  );
  if (inLine.pairs.length === 0) return found;
  const samples: readonly (readonly IAutoMovieQuaternion[])[] = bones.map(
    (bone, index) => parents[index]! < 0 ? [] : turns(bone),
  );
  const count: number = Math.max(1, ...samples.map(({ length }) => length));
  const counts: Uint32Array = new Uint32Array(inLine.pairs.length);
  // Two joints that follow each other differ in the parity of their depth, so every turn
  // of one meets every turn of the other.
  for (let even: number = 0; even < count; ++even)
    for (let odd: number = 0; odd < count; ++odd) {
      const pose: Float64Array = placed((index) => {
        const own: readonly IAutoMovieQuaternion[] = samples[index]!;
        return own[(depths[index]! % 2 === 0 ? even : odd) % Math.max(1, own.length)] ?? null;
      });
      for (const pair of inLine.near([pose], 0)) ++counts[pair]!;
    }
  for (const [pair, { first, second }] of inLine.pairs.entries()) {
    const share: number = counts[pair]! / (count * count);
    if (share > 0.5)
      found.push({ a: first.bone, b: second.bone, joints: 2, depth: null, share });
  }
  return found;

  function pairsOf(wanted: (first: number, second: number) => boolean) {
    return AutoMovieGeometrySeparationOperations.prepareSeparationSet({
      bodies: [{ bones, segments: parts, joints }],
      gap: (first, second) =>
        depths[first.index] !== undefined && depths[second.index] !== undefined &&
        wanted(first.index, second.index) ? 0 : null,
    });
  }

  function placed(
    turn: (index: number) => IAutoMovieQuaternion | null,
  ): Float64Array {
    const pose: Float64Array = new Float64Array(7 * parts.length);
    const frames: { position: IAutoMovieVector3; rotation: IAutoMovieQuaternion }[] = [];
    for (const index of order) {
      const { origin } = parts[index]!;
      const parent: number = parents[index]!;
      const own: IAutoMovieQuaternion = turn(index) ?? AutoMovieGeometryQuaternion.identity();
      const carrier = frames[parent];
      const frame = carrier === undefined
        ? { position: origin, rotation: own }
        : {
            position: AutoMovieGeometryVector3.add(
              carrier.position,
              AutoMovieGeometryQuaternion.rotateVector(
                carrier.rotation,
                AutoMovieGeometryVector3.subtract(origin, parts[parent]!.origin),
              ),
            ),
            rotation: AutoMovieGeometryQuaternion.multiply(carrier.rotation, own),
          };
      frames[index] = frame;
      const { position: p, rotation: r } = frame;
      pose.set([p.x, p.y, p.z, r.x, r.y, r.z, r.w], 7 * index);
    }
    return pose;
  }

  function jointsBetween(first: number, second: number): number {
    let [a, b, steps]: [number, number, number] = [first, second, 0];
    for (; a !== b; ++steps)
      if (depths[a]! >= depths[b]!) a = parents[a]!;
      else b = parents[b]!;
    return steps;
  }
}
export namespace overlappingParts {
  /** One rigid part of a body at rest. */
  export interface IPart {
    readonly bone: string;

    /** The part that carries it, `null` for the root. */
    readonly parent: string | null;

    /** Its joint in the rest pose of the body, metres. */
    readonly origin: IAutoMovieVector3;

    /** Its solids in its own frame. */
    readonly shapes: readonly IAutoMoviePhysicalShape[];
  }

  /** Two parts that lie in each other. */
  export interface IOverlap {
    readonly a: string;
    readonly b: string;

    /** Number of joints between them. */
    readonly joints: number;

    /** Depth of the overlap at rest in metres, `null` where they are apart at rest. */
    readonly depth: number | null;

    /** Share of the sampled turns in which they overlap, `null` where the rest decided. */
    readonly share: number | null;
  }
}

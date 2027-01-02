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
  minJoints: number = 2,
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

  // Outward-rounded world AABBs at rest discharge strictly disjoint pairs
  // without preparing convex separation cores for untouched carriers.
  const bounds: readonly (IRestBox | null)[] = parts.map((part, index) =>
    depths[index] === undefined || part.shapes.length === 0 ? null : restPartBox(part),
  );
  const candidateKeys: Set<string> = new Set();
  const participating: Set<number> = new Set();
  for (let i: number = 0; i < parts.length; ++i) {
    const boxA: IRestBox | null = bounds[i]!;
    if (boxA === null) continue;
    for (let j: number = i + 1; j < parts.length; ++j) {
      const boxB: IRestBox | null = bounds[j]!;
      if (boxB === null) continue;
      if (parents[i] === j || parents[j] === i) continue;
      if (minJoints > 2 && jointsBetween(i, j) < minJoints) continue;
      if (!boxesOverlap(boxA, boxB)) continue;
      candidateKeys.add(`${i}/${j}`);
      participating.add(i);
      participating.add(j);
    }
  }
  if (candidateKeys.size > 0) {
    const active: readonly number[] = [...participating].sort((a, b) => a - b);
    const activeParts: readonly overlappingParts.IPart[] = active.map((index) => parts[index]!);
    const activeBones: readonly string[] = active.map((index) => bones[index]!);
    const activeJoints: readonly { parent: string; child: string }[] = joints.filter(
      ({ parent, child }) =>
        participating.has(bones.indexOf(parent)) && participating.has(bones.indexOf(child)),
    );
    const restSet = AutoMovieGeometrySeparationOperations.prepareSeparationSet({
      bodies: [{ bones: activeBones, segments: activeParts, joints: activeJoints }],
      gap: (first, second) => {
        const origA: number = active[first.index]!;
        const origB: number = active[second.index]!;
        const key: string = origA < origB ? `${origA}/${origB}` : `${origB}/${origA}`;
        return candidateKeys.has(key) ? 0 : null;
      },
    });
    const stillActive: Float64Array = new Float64Array(7 * active.length);
    for (let k: number = 0; k < active.length; ++k) {
      const { x, y, z } = parts[active[k]!]!.origin;
      stillActive.set([x, y, z, 0, 0, 0, 1], 7 * k);
    }
    const still: readonly Float64Array[] = [stillActive];
    const out = AutoMovieGeometrySeparationOperations.createSeparation();
    for (const pair of restSet.near(still, 0)) {
      const { first, second } = restSet.pairs[pair]!;
      restSet.read(pair, still, out);
      found.push({
        a: first.bone,
        b: second.bone,
        joints: jointsBetween(active[first.index]!, active[second.index]!),
        depth: -out.distance,
        share: null,
      });
    }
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

interface IRestBox {
  readonly minX: number;
  readonly maxX: number;
  readonly minY: number;
  readonly maxY: number;
  readonly minZ: number;
  readonly maxZ: number;
}

/** Conservative outward-rounded world AABB of one rigid part at rest. */
function restPartBox(part: overlappingParts.IPart): IRestBox {
  let minX: number = Infinity;
  let maxX: number = -Infinity;
  let minY: number = Infinity;
  let maxY: number = -Infinity;
  let minZ: number = Infinity;
  let maxZ: number = -Infinity;
  const { x: ox, y: oy, z: oz } = part.origin;
  function include(x: number, y: number, z: number, pad: number): void {
    const wx: number = ox + x;
    const wy: number = oy + y;
    const wz: number = oz + z;
    if (wx - pad < minX) minX = wx - pad;
    if (wx + pad > maxX) maxX = wx + pad;
    if (wy - pad < minY) minY = wy - pad;
    if (wy + pad > maxY) maxY = wy + pad;
    if (wz - pad < minZ) minZ = wz - pad;
    if (wz + pad > maxZ) maxZ = wz + pad;
  }
  for (const shape of part.shapes) {
    const { position: p, rotation: r } = shape.transform;
    const identity: boolean = r.x === 0 && r.y === 0 && r.z === 0 && (r.w === 1 || r.w === -1);
    if (shape.kind === "sphere") {
      include(p.x, p.y, p.z, shape.radius);
    } else if (shape.kind === "capsule") {
      const axis: IAutoMovieVector3 = identity
        ? { x: 0, y: shape.halfLength, z: 0 }
        : AutoMovieGeometryQuaternion.rotateVector(r, { x: 0, y: shape.halfLength, z: 0 });
      include(p.x + axis.x, p.y + axis.y, p.z + axis.z, shape.radius);
      include(p.x - axis.x, p.y - axis.y, p.z - axis.z, shape.radius);
    } else if (shape.kind === "hull") {
      for (const point of shape.points) {
        const rotated: IAutoMovieVector3 = identity
          ? point
          : AutoMovieGeometryQuaternion.rotateVector(r, point);
        include(p.x + rotated.x, p.y + rotated.y, p.z + rotated.z, 0);
      }
    } else if (shape.kind === "box") {
      const { x: hx, y: hy, z: hz } = shape.halfExtents;
      for (const sx of [-1, 1])
        for (const sy of [-1, 1])
          for (const sz of [-1, 1]) {
            const corner: IAutoMovieVector3 = { x: sx * hx, y: sy * hy, z: sz * hz };
            const rotated: IAutoMovieVector3 = identity
              ? corner
              : AutoMovieGeometryQuaternion.rotateVector(r, corner);
            include(p.x + rotated.x, p.y + rotated.y, p.z + rotated.z, 0);
          }
    } else {
      return {
        minX: -Infinity, maxX: Infinity,
        minY: -Infinity, maxY: Infinity,
        minZ: -Infinity, maxZ: Infinity,
      };
    }
  }
  const scale: number = Math.max(
    1,
    Math.abs(minX), Math.abs(maxX),
    Math.abs(minY), Math.abs(maxY),
    Math.abs(minZ), Math.abs(maxZ),
  );
  const margin: number = 64 * Number.EPSILON * scale;
  return {
    minX: minX - margin, maxX: maxX + margin,
    minY: minY - margin, maxY: maxY + margin,
    minZ: minZ - margin, maxZ: maxZ + margin,
  };
}

function boxesOverlap(a: IRestBox, b: IRestBox): boolean {
  return a.maxX >= b.minX && b.maxX >= a.minX &&
    a.maxY >= b.minY && b.maxY >= a.minY &&
    a.maxZ >= b.minZ && b.maxZ >= a.minZ;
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

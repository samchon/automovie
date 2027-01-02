import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometrySeparationOperations,
} from "@automovie/geometry";
import type {
  IAutoMoviePhysicalShape,
  IAutoMovieQuaternion,
  IAutoMovieRigRelationApart,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { FIGURE_SIDES } from "./FIGURE_SIDES";
import type { IHumanFigure } from "./IHumanFigure";

/**
 * State that each forearm and each hand keeps out of the trunk, so that whoever solves a pose
 * finds the elbow a place outside the body.
 *
 * The upper arm is left out, because it hangs on the trunk and overlaps it by construction, and
 * the forearm begins at its lower end. The fingers go with the hand.
 *
 * The pairs are declared. Calculated is one distance for each, once for a person: an arm that
 * hangs at rest lies in the hips of some people, and may lie no deeper in any other pose. A
 * staging that states a touch, such as a hand on the hip, outranks these relations.
 *
 * @param frames World frames of the links at clinical zero.
 */
export function figureRelations(
  { solids }: Pick<IHumanFigure, "solids">,
  frames: ReadonlyMap<string, IAutoMovieRigidTransform>,
): readonly IAutoMovieRigRelationApart[] {
  const parts: readonly ISegment[] = solids
    .map(({ carrier: { bone }, shapes }): ISegment => ({ bone, shapes }))
    .filter(({ bone, shapes }) => (ARMS.has(bone) || TRUNK.has(bone)) && shapes.length > 0);
  if (parts.length < 2) return [];

  // Outward-rounded rest-pose world AABBs discharge strictly disjoint pairs
  // and shapes without preparing convex separation cores.
  const shapeBoxes: readonly (readonly IRestBox[])[] = parts.map(({ bone, shapes }) => {
    const frame: IAutoMovieRigidTransform = frames.get(bone) ?? IDENTITY_TRANSFORM;
    return shapes.map((shape): IRestBox => shapeWorldBox(shape, frame));
  });
  const partBoxes: readonly IRestBox[] = shapeBoxes.map(unionBoxes);

  const relations: IAutoMovieRigRelationApart[] = [];
  const candidateRelIndex: Map<string, number> = new Map();
  const activeShapes: readonly Set<number>[] = parts.map((): Set<number> => new Set());
  const participating: Set<number> = new Set();

  for (let i: number = 0; i < parts.length; ++i) {
    const first: ISegment = parts[i]!;
    const firstIsArm: boolean = ARMS.has(first.bone);
    for (let j: number = i + 1; j < parts.length; ++j) {
      const second: ISegment = parts[j]!;
      if (first.bone === second.bone) continue;
      if (firstIsArm === ARMS.has(second.bone)) continue;
      const [arm, trunk]: readonly [string, string] = firstIsArm
        ? [first.bone, second.bone]
        : [second.bone, first.bone];
      const id: string = `${arm}/${trunk}`;
      const relIndex: number = relations.length;
      relations.push({
        type: "apart",
        id,
        a: [arm],
        b: [trunk],
        gap: 0,
        tolerance: TOLERANCE,
      });
      if (!boxesOverlap(partBoxes[i]!, partBoxes[j]!)) continue;
      const boxesA: readonly IRestBox[] = shapeBoxes[i]!;
      const boxesB: readonly IRestBox[] = shapeBoxes[j]!;
      let anyOverlap: boolean = false;
      for (let sa: number = 0; sa < boxesA.length; ++sa) {
        const boxA: IRestBox = boxesA[sa]!;
        for (let sb: number = 0; sb < boxesB.length; ++sb) {
          if (!boxesOverlap(boxA, boxesB[sb]!)) continue;
          anyOverlap = true;
          activeShapes[i]!.add(sa);
          activeShapes[j]!.add(sb);
        }
      }
      if (!anyOverlap) continue;
      candidateRelIndex.set(id, relIndex);
      participating.add(i);
      participating.add(j);
    }
  }

  if (candidateRelIndex.size === 0) return relations;

  const active: readonly number[] = [...participating].sort((a, b) => a - b);
  const activeSegments: readonly ISegment[] = active.map((index): ISegment => {
    const part: ISegment = parts[index]!;
    const kept: readonly number[] = [...activeShapes[index]!].sort((a, b) => a - b);
    return {
      bone: part.bone,
      shapes: kept.map((shapeIndex): IAutoMoviePhysicalShape => part.shapes[shapeIndex]!),
    };
  });
  const restSet = AutoMovieGeometrySeparationOperations.prepareSeparationSet({
    bodies: [{ bones: activeSegments.map(({ bone }) => bone), segments: activeSegments }],
    gap: (first, second): number | null => {
      if (ARMS.has(first.bone) === ARMS.has(second.bone)) return null;
      const id: string = ARMS.has(first.bone)
        ? `${first.bone}/${second.bone}`
        : `${second.bone}/${first.bone}`;
      return candidateRelIndex.has(id) ? 0 : null;
    },
  });
  const restFlat: Float64Array = new Float64Array(7 * activeSegments.length);
  for (let k: number = 0; k < activeSegments.length; ++k) {
    const frame: IAutoMovieRigidTransform | undefined = frames.get(activeSegments[k]!.bone);
    if (frame === undefined) {
      restFlat[7 * k + 6] = 1;
    } else {
      const { position: p, rotation: r } = frame;
      const base: number = 7 * k;
      restFlat[base] = p.x;
      restFlat[base + 1] = p.y;
      restFlat[base + 2] = p.z;
      restFlat[base + 3] = r.x;
      restFlat[base + 4] = r.y;
      restFlat[base + 5] = r.z;
      restFlat[base + 6] = r.w;
    }
  }
  const rest: readonly Float64Array[] = [restFlat];
  const nearPairs: readonly number[] = restSet.near(rest, 0);
  if (nearPairs.length === 0) return relations;

  const out = AutoMovieGeometrySeparationOperations.createSeparation();
  for (const pair of nearPairs) {
    const { first, second } = restSet.pairs[pair]!;
    const id: string = ARMS.has(first.bone)
      ? `${first.bone}/${second.bone}`
      : `${second.bone}/${first.bone}`;
    const relIndex: number = candidateRelIndex.get(id)!;
    restSet.read(pair, rest, out);
    relations[relIndex] = {
      ...relations[relIndex]!,
      gap: Math.min(0, out.distance),
    };
  }
  return relations;
}

interface ISegment {
  readonly bone: string;
  readonly shapes: readonly IAutoMoviePhysicalShape[];
}

interface IRestBox {
  readonly minX: number;
  readonly maxX: number;
  readonly minY: number;
  readonly maxY: number;
  readonly minZ: number;
  readonly maxZ: number;
}

function isIdentityQuaternion(q: IAutoMovieQuaternion): boolean {
  return q.x === 0 && q.y === 0 && q.z === 0 && (q.w === 1 || q.w === -1);
}

function shapeWorldBox(
  shape: IAutoMoviePhysicalShape,
  frame: IAutoMovieRigidTransform,
): IRestBox {
  const { position: fp, rotation: fr } = frame;
  const { position: p, rotation: r } = shape.transform;
  const frameId: boolean = isIdentityQuaternion(fr);
  const shapeId: boolean = isIdentityQuaternion(r);
  const origin: IAutoMovieVector3 = frameId
    ? { x: fp.x + p.x, y: fp.y + p.y, z: fp.z + p.z }
    : ((): IAutoMovieVector3 => {
        const rotated: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(fr, p);
        return { x: fp.x + rotated.x, y: fp.y + rotated.y, z: fp.z + rotated.z };
      })();
  const worldRot: IAutoMovieQuaternion = frameId
    ? r
    : shapeId
      ? fr
      : AutoMovieGeometryQuaternion.multiply(fr, r);
  const worldId: boolean = isIdentityQuaternion(worldRot);

  let scale: number =
    Math.abs(fp.x) + Math.abs(fp.y) + Math.abs(fp.z) +
    Math.abs(p.x) + Math.abs(p.y) + Math.abs(p.z);
  let minX: number;
  let maxX: number;
  let minY: number;
  let maxY: number;
  let minZ: number;
  let maxZ: number;

  if (shape.kind === "sphere") {
    const radius: number = Math.abs(shape.radius);
    scale += radius;
    minX = origin.x - radius;
    maxX = origin.x + radius;
    minY = origin.y - radius;
    maxY = origin.y + radius;
    minZ = origin.z - radius;
    maxZ = origin.z + radius;
  } else if (shape.kind === "capsule") {
    const radius: number = Math.abs(shape.radius);
    const halfLength: number = Math.abs(shape.halfLength);
    scale += halfLength + radius;
    const axis: IAutoMovieVector3 = worldId
      ? { x: 0, y: halfLength, z: 0 }
      : AutoMovieGeometryQuaternion.rotateVector(worldRot, { x: 0, y: shape.halfLength, z: 0 });
    const rx: number = Math.abs(axis.x) + radius;
    const ry: number = Math.abs(axis.y) + radius;
    const rz: number = Math.abs(axis.z) + radius;
    minX = origin.x - rx;
    maxX = origin.x + rx;
    minY = origin.y - ry;
    maxY = origin.y + ry;
    minZ = origin.z - rz;
    maxZ = origin.z + rz;
  } else if (shape.kind === "box") {
    const hx: number = Math.abs(shape.halfExtents.x);
    const hy: number = Math.abs(shape.halfExtents.y);
    const hz: number = Math.abs(shape.halfExtents.z);
    scale += hx + hy + hz;
    let rx: number;
    let ry: number;
    let rz: number;
    if (worldId) {
      rx = hx;
      ry = hy;
      rz = hz;
    } else {
      const c0: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(worldRot, UNIT_X);
      const c1: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(worldRot, UNIT_Y);
      const c2: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(worldRot, UNIT_Z);
      rx = Math.abs(c0.x) * hx + Math.abs(c1.x) * hy + Math.abs(c2.x) * hz;
      ry = Math.abs(c0.y) * hx + Math.abs(c1.y) * hy + Math.abs(c2.y) * hz;
      rz = Math.abs(c0.z) * hx + Math.abs(c1.z) * hy + Math.abs(c2.z) * hz;
    }
    minX = origin.x - rx;
    maxX = origin.x + rx;
    minY = origin.y - ry;
    maxY = origin.y + ry;
    minZ = origin.z - rz;
    maxZ = origin.z + rz;
  } else if (shape.kind === "hull") {
    const points: readonly IAutoMovieVector3[] = shape.points;
    if (points.length === 0) return INFINITE_BOX;
    minX = Infinity;
    maxX = -Infinity;
    minY = Infinity;
    maxY = -Infinity;
    minZ = Infinity;
    maxZ = -Infinity;
    let maxLocal: number = 0;
    if (worldId) {
      for (let i: number = 0; i < points.length; ++i) {
        const pt: IAutoMovieVector3 = points[i]!;
        const localMag: number = Math.abs(pt.x) + Math.abs(pt.y) + Math.abs(pt.z);
        if (localMag > maxLocal) maxLocal = localMag;
        const wx: number = origin.x + pt.x;
        const wy: number = origin.y + pt.y;
        const wz: number = origin.z + pt.z;
        if (wx < minX) minX = wx;
        if (wx > maxX) maxX = wx;
        if (wy < minY) minY = wy;
        if (wy > maxY) maxY = wy;
        if (wz < minZ) minZ = wz;
        if (wz > maxZ) maxZ = wz;
      }
    } else {
      const c0: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(worldRot, UNIT_X);
      const c1: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(worldRot, UNIT_Y);
      const c2: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(worldRot, UNIT_Z);
      for (let i: number = 0; i < points.length; ++i) {
        const pt: IAutoMovieVector3 = points[i]!;
        const localMag: number = Math.abs(pt.x) + Math.abs(pt.y) + Math.abs(pt.z);
        if (localMag > maxLocal) maxLocal = localMag;
        const wx: number = origin.x + c0.x * pt.x + c1.x * pt.y + c2.x * pt.z;
        const wy: number = origin.y + c0.y * pt.x + c1.y * pt.y + c2.y * pt.z;
        const wz: number = origin.z + c0.z * pt.x + c1.z * pt.y + c2.z * pt.z;
        if (wx < minX) minX = wx;
        if (wx > maxX) maxX = wx;
        if (wy < minY) minY = wy;
        if (wy > maxY) maxY = wy;
        if (wz < minZ) minZ = wz;
        if (wz > maxZ) maxZ = wz;
      }
    }
    scale += maxLocal;
  } else {
    return INFINITE_BOX;
  }

  if (
    !(Math.abs(minX) < Infinity && Math.abs(maxX) < Infinity &&
      Math.abs(minY) < Infinity && Math.abs(maxY) < Infinity &&
      Math.abs(minZ) < Infinity && Math.abs(maxZ) < Infinity)
  ) {
    return INFINITE_BOX;
  }

  const extent: number = Math.max(
    scale,
    Math.abs(minX), Math.abs(maxX),
    Math.abs(minY), Math.abs(maxY),
    Math.abs(minZ), Math.abs(maxZ),
  );
  const margin: number = 128 * (Number.EPSILON * extent + Number.MIN_VALUE);
  return {
    minX: minX - margin,
    maxX: maxX + margin,
    minY: minY - margin,
    maxY: maxY + margin,
    minZ: minZ - margin,
    maxZ: maxZ + margin,
  };
}

function unionBoxes(boxes: readonly IRestBox[]): IRestBox {
  let minX: number = Infinity;
  let maxX: number = -Infinity;
  let minY: number = Infinity;
  let maxY: number = -Infinity;
  let minZ: number = Infinity;
  let maxZ: number = -Infinity;
  for (let i: number = 0; i < boxes.length; ++i) {
    const b: IRestBox = boxes[i]!;
    if (b.minX < minX) minX = b.minX;
    if (b.maxX > maxX) maxX = b.maxX;
    if (b.minY < minY) minY = b.minY;
    if (b.maxY > maxY) maxY = b.maxY;
    if (b.minZ < minZ) minZ = b.minZ;
    if (b.maxZ > maxZ) maxZ = b.maxZ;
  }
  return { minX, maxX, minY, maxY, minZ, maxZ };
}

function boxesOverlap(a: IRestBox, b: IRestBox): boolean {
  return a.maxX >= b.minX && b.maxX >= a.minX &&
    a.maxY >= b.minY && b.maxY >= a.minY &&
    a.maxZ >= b.minZ && b.maxZ >= a.minZ;
}

/** The arm links checked against the trunk. */
const ARMS: ReadonlySet<string> = new Set(
  FIGURE_SIDES.flatMap((side) => [`${side}LowerArm`, `${side}Hand`]),
);

/** The links of the trunk. */
const TRUNK: ReadonlySet<string> = new Set(["hips", "spine", "chest"]);

/** Metres by which a solve of several chains may miss a target. */
const TOLERANCE: number = 0.001;

const UNIT_X: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
const UNIT_Y: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
const UNIT_Z: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };

const IDENTITY_TRANSFORM: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};

const INFINITE_BOX: IRestBox = {
  minX: -Infinity,
  maxX: Infinity,
  minY: -Infinity,
  maxY: Infinity,
  minZ: -Infinity,
  maxZ: Infinity,
};

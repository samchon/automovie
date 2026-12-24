import type {
  AutoMovieHumanoidBone,
  AutoMovieSkinJoint,
  AutoMovieVector3Tuple,
  IAutoMovieMesh,
  IAutoMovieMeshSkin,
  IAutoMovieSkeleton,
} from "@automovie/interface";

import type { IHumanJointSkinLoss } from "./IHumanJointSkinLoss";

/**
 * Prepare the reading of how far a pose collapses the skin round one joint.
 *
 * The skin of a joint is what the joint bends: the faces whose corners all hold
 * at least a tenth of their weight on each side of it. This needs no length, so
 * it holds for a finger as for a hip.
 *
 * @param mesh The skin at rest, metres.
 * @param skeleton The rig whose bones and helpers the skin's joints name.
 * @param bone The joint to read.
 * @returns The loss at posed positions of the same vertices, or null when the
 *   joint bends no face.
 */
export function prepareHumanJointSkinLoss(
  mesh: Pick<IAutoMovieMesh, "positions" | "indices"> & { readonly skin: IAutoMovieMeshSkin },
  skeleton: Pick<IAutoMovieSkeleton, "bones" | "helpers">,
  bone: AutoMovieHumanoidBone,
): ((posed: ArrayLike<number>) => IHumanJointSkinLoss) | null {
  const { positions, skin } = mesh;
  const count: number = positions.length / 3;
  const indices: ArrayLike<number> = mesh.indices ?? Array.from({ length: count }, (_, v) => v);
  const beyond: boolean[] = skin.joints.map((joint) => rides(joint, bone, skeleton, skin));
  const stride: number = skin.influences ?? 4;
  const bent: boolean[] = Array.from({ length: count }, (_, v): boolean => {
    let share: number = 0;
    for (let k = stride * v; k < stride * (v + 1); ++k)
      if (beyond[skin.boneIndices[k]!]) share += skin.weights[k]!;
    return share >= SHARE && share <= 1 - SHARE;
  });
  // Vertices that a seam doubles are one corner of the surface.
  const welded: Map<string, number> = new Map();
  const corner = (v: number): number => {
    const key: string = at(positions, v).join();
    if (!welded.has(key)) welded.set(key, v);
    return welded.get(key)!;
  };
  const faces: IFace[] = [];
  const points: Set<number> = new Set();
  const edges: Map<string, IFace[]> = new Map();
  for (let i = 0; i < indices.length; i += 3) {
    const own: AutoMovieVector3Tuple = [indices[i]!, indices[i + 1]!, indices[i + 2]!];
    if (!own.every((v) => bent[v])) continue;
    const area: number = Math.hypot(...normalOf(positions, own)) / 2;
    if (area === 0) continue;
    const face: IFace = { corners: own, area };
    faces.push(face);
    const ring: number[] = own.map(corner);
    ring.forEach((a, k): void => {
      points.add(a);
      const b: number = ring[(k + 1) % 3]!;
      const key: string = `${Math.min(a, b)}/${Math.max(a, b)}`;
      const beside: IFace[] | undefined = edges.get(key);
      if (beside) beside.push(face);
      else edges.set(key, [face]);
    });
  }
  if (faces.length === 0) return null;
  const whole: number = faces.reduce((sum, { area }) => sum + area, 0);
  const cloud: number[] = [...points];
  const size: number = spreadOf(positions, cloud);
  const open: [IFace, IFace][] = [...edges.values()].flatMap((beside): [IFace, IFace][] => {
    if (beside.length !== 2) return [];
    const [a, b] = beside as [IFace, IFace];
    return cosine(normalOf(positions, a.corners), normalOf(positions, b.corners)) > OPEN ? [[a, b]] : [];
  });
  return (posed: ArrayLike<number>): IHumanJointSkinLoss => {
    const normals: Map<IFace, AutoMovieVector3Tuple> = new Map(
      faces.map((face) => [face, normalOf(posed, face.corners)]),
    );
    let lost: number = 0;
    for (const [{ area }, normal] of normals)
      if (Math.hypot(...normal) / 2 < SQUEEZED * area) lost += area;
    let turned: number = 0;
    for (const [a, b] of open)
      if (cosine(normals.get(a)!, normals.get(b)!) < CLOSED) turned += (a.area + b.area) / 3;
    return {
      // A flat patch of skin has no spread to lose.
      hull: size > 0 ? Math.cbrt(spreadOf(posed, cloud) / size) : 1,
      lost: lost / whole,
      turned: turned / whole,
    };
  };
}

/** A face that the joint bends, with its area at rest. */
interface IFace {
  corners: AutoMovieVector3Tuple;
  area: number;
}

/** Whether a joint of the skin is carried by the bone: the bone, its helpers or what follows it. */
function rides(
  joint: AutoMovieSkinJoint,
  bone: AutoMovieHumanoidBone,
  skeleton: Pick<IAutoMovieSkeleton, "bones" | "helpers">,
  skin: IAutoMovieMeshSkin,
): boolean {
  for (let at: AutoMovieSkinJoint | null | undefined = joint; at; ) {
    if (at === bone) return true;
    const name: AutoMovieSkinJoint = at;
    at = skeleton.bones.find((one) => one.bone === name)?.parent
      ?? skeleton.helpers?.find((one) => one.bone === name)?.parent
      ?? skin.rollHelpers?.find((one) => one.name === name)?.parent;
  }
  return false;
}

/** The volume spanned by the points' deviations in three directions. */
function spreadOf(positions: ArrayLike<number>, points: readonly number[]): number {
  const mean: AutoMovieVector3Tuple = [0, 0, 0];
  for (const v of points) at(positions, v).forEach((x, k): void => { mean[k]! += x / points.length; });
  let [xx, yy, zz, xy, yz, xz]: number[] = [0, 0, 0, 0, 0, 0];
  for (const v of points) {
    const [x, y, z] = at(positions, v).map((value, k) => value - mean[k]!) as AutoMovieVector3Tuple;
    xx! += x * x; yy! += y * y; zz! += z * z;
    xy! += x * y; yz! += y * z; xz! += x * z;
  }
  return Math.sqrt(Math.max(0,
    xx! * (yy! * zz! - yz! * yz!) - xy! * (xy! * zz! - yz! * xz!) + xz! * (xy! * yz! - yy! * xz!)));
}

/** A face's normal, twice its area long. */
function normalOf(positions: ArrayLike<number>, corners: AutoMovieVector3Tuple): AutoMovieVector3Tuple {
  const [a, b, c] = corners.map((v) => at(positions, v)) as [AutoMovieVector3Tuple, AutoMovieVector3Tuple, AutoMovieVector3Tuple];
  const [ux, uy, uz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const [wx, wy, wz] = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
  return [uy * wz - uz * wy, uz * wx - ux * wz, ux * wy - uy * wx];
}

/** Cosine between two normals. A face without area has none, so it counts as open. */
function cosine(a: AutoMovieVector3Tuple, b: AutoMovieVector3Tuple): number {
  const length: number = Math.hypot(...a) * Math.hypot(...b);
  return length === 0 ? 1 : (a[0] * b[0] + a[1] * b[1] + a[2] * b[2]) / length;
}

function at(positions: ArrayLike<number>, v: number): AutoMovieVector3Tuple {
  return [positions[3 * v]!, positions[3 * v + 1]!, positions[3 * v + 2]!];
}

/** Least weight that a corner holds on each side of the joint. */
const SHARE: number = 0.1;

/** Share of its rest area below which a face counts as squeezed away. */
const SQUEEZED: number = 0.2;

/** Cosine of the 60 degrees within which two faces count as open at rest. */
const OPEN: number = 0.5;

/** Cosine of the 150 degrees of turn beyond which two faces count as closed. */
const CLOSED: number = -0.866;

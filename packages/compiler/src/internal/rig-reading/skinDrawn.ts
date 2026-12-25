import {
  AutoMovieGeometryPrimitiveMeshingOperations,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRigPoseOperations,
  AutoMovieGeometryRigidTransform,
} from "@automovie/geometry";
import type {
  IAutoMovieMesh,
  IAutoMovieMeshSkin,
  IAutoMovieModelPart,
  IAutoMovieRigLink,
  IAutoMovieRigidTransform,
  IAutoMovieSkinRig,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareOutside } from "./prepareOutside";
import { rigidFrame } from "./rigidFrame";

/** A convex solid of a link and the distance of a point from it. */
export interface IOutside {
  readonly id: string;
  readonly distance: (point: IAutoMovieVector3) => number;
}

const IDENTITY: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: AutoMovieGeometryQuaternion.identity(),
};

/**
 * Measure for each link how far a skinned or bone-attached surface stands outside its solids,
 * metres, from the rest mesh and skin weights alone.
 *
 * Each vertex of a skinned mesh belongs to the joint with the greatest positive weight; a helper
 * joint without solids walks up `skinRig` to its carrying link. A triangle whose corners all
 * belong to one link takes the convex bound across its corners, and a seam triangle across links
 * takes each corner on its own link.
 *
 * Returns `Infinity` for a link that carries a surface without convex solids or a known rest
 * frame, and `lost: true` when a part names a bone or joint that belongs to no link of the rig.
 */
export function skinDrawn(
  links: readonly IAutoMovieRigLink[],
  bent: readonly IAutoMovieModelPart[],
  skinRig: IAutoMovieSkinRig | null,
  fallbackFrames: ReadonlyMap<string, IAutoMovieRigidTransform>,
  solidsByLink: ReadonlyMap<string, readonly IOutside[]>,
): { readonly far: ReadonlyMap<string, number>; readonly lost: boolean } {
  const allLinks: ReadonlySet<string> = new Set(links.map((link) => link.id));
  const restFrames: Map<string, IAutoMovieRigidTransform> = new Map(fallbackFrames);
  const parentOf: Map<string, string> = new Map();
  if (skinRig !== null) {
    const poser = AutoMovieGeometryRigPoseOperations.prepareRigPoser(skinRig);
    poser.rig.links.forEach(({ id }, index) => {
      restFrames.set(id, {
        position: AutoMovieGeometryRigPoseOperations.linkPlace(poser.rest.frames, index),
        rotation: AutoMovieGeometryRigPoseOperations.linkTurn(poser.rest.frames, index),
      });
    });
    for (const joint of skinRig.rig.joints ?? [])
      parentOf.set(joint.child, joint.parent);
  }

  /** Walk from a joint or bone id up helper parents to a link of `rig.links`. */
  const resolveLink = (id: string): string | null => {
    const seen: Set<string> = new Set();
    let current: string | undefined = id;
    while (current !== undefined && !seen.has(current)) {
      if (allLinks.has(current)) return current;
      seen.add(current);
      current = parentOf.get(current);
    }
    return null;
  };

  const far: Map<string, number> = new Map();
  let lost: boolean = false;
  const record = (linkId: string, distance: number): void => {
    far.set(linkId, Math.max(far.get(linkId) ?? 0, distance));
  };

  for (const part of bent) {
    if (part.geometry.type === "mesh" && part.geometry.mesh.skin !== null) {
      if (measureSkinned(part, part.geometry.mesh, part.geometry.mesh.skin))
        lost = true;
      continue;
    }
    if (part.attachedBone !== null) {
      const owner: string | null = resolveLink(part.attachedBone);
      if (owner === null) {
        lost = true;
        continue;
      }
      const solids: readonly IOutside[] = solidsByLink.get(owner) ?? [];
      if (solids.length === 0) {
        record(owner, Infinity);
        continue;
      }
      let toLink: IAutoMovieRigidTransform = IDENTITY;
      if (part.attachedBone !== owner) {
        const boneFrame: IAutoMovieRigidTransform | undefined = restFrames.get(part.attachedBone);
        const ownerFrame: IAutoMovieRigidTransform | undefined = restFrames.get(owner);
        if (boneFrame === undefined || ownerFrame === undefined) {
          record(owner, Infinity);
          continue;
        }
        toLink = AutoMovieGeometryRigidTransform.prepareRelative(ownerFrame)(boneFrame);
      }
      record(owner, partOutside(part, toLink, solids));
    }
  }

  return { far, lost };

  function measureSkinned(
    part: IAutoMovieModelPart,
    mesh: IAutoMovieMesh,
    skin: IAutoMovieMeshSkin,
  ): boolean {
    const influences: number = skin.influences ?? 4;
    const count: number = mesh.positions.length / 3;
    const scale: IAutoMovieVector3 = part.transform?.scale ?? { x: 1, y: 1, z: 1 };
    const partToModel: ((point: IAutoMovieVector3) => IAutoMovieVector3) | null =
      part.transform === null
        ? null
        : AutoMovieGeometryRigidTransform.preparePoint(rigidFrame(part.transform));

    const owners: (string | null)[] = [];
    const toLinkOf: (((point: IAutoMovieVector3) => IAutoMovieVector3) | null)[] = [];
    let partLost: boolean = false;
    for (let joint: number = 0; joint < skin.joints.length; ++joint) {
      const jointId: string = skin.joints[joint]!;
      const owner: string | null = resolveLink(jointId);
      owners.push(owner);
      if (owner === null) {
        toLinkOf.push(null);
        continue;
      }
      const bindFrame: IAutoMovieRigidTransform | null =
        skin.binds?.[joint] !== undefined
          ? rigidFrame(skin.binds[joint]!)
          : (restFrames.get(owner) ?? null);
      toLinkOf.push(
        bindFrame === null
          ? null
          : AutoMovieGeometryRigidTransform.preparePoint(
              AutoMovieGeometryRigidTransform.inverse(bindFrame),
            ),
      );
    }

    const vertexOwner: (string | null)[] = new Array(count).fill(null);
    const vertexDistances: (readonly number[] | null)[] = new Array(count).fill(null);
    for (let vertex: number = 0; vertex < count; ++vertex) {
      let bestJoint: number = -1;
      let bestWeight: number = 0;
      const base: number = influences * vertex;
      for (let slot: number = 0; slot < influences; ++slot) {
        const weight: number = skin.weights[base + slot] ?? 0;
        if (weight > bestWeight) {
          bestWeight = weight;
          bestJoint = skin.boneIndices[base + slot] ?? -1;
        }
      }
      if (bestJoint < 0 || bestJoint >= skin.joints.length) continue;
      const owner: string | null = owners[bestJoint] ?? null;
      if (owner === null) {
        partLost = true;
        continue;
      }
      const solids: readonly IOutside[] = solidsByLink.get(owner) ?? [];
      const toLink = toLinkOf[bestJoint] ?? null;
      if (solids.length === 0 || toLink === null) {
        record(owner, Infinity);
        continue;
      }
      const raw: IAutoMovieVector3 = {
        x: mesh.positions[3 * vertex]! * scale.x,
        y: mesh.positions[3 * vertex + 1]! * scale.y,
        z: mesh.positions[3 * vertex + 2]! * scale.z,
      };
      const local: IAutoMovieVector3 = toLink(
        partToModel === null ? raw : partToModel(raw),
      );
      vertexOwner[vertex] = owner;
      vertexDistances[vertex] = solids.map((solid) => solid.distance(local));
    }

    const corners: number = mesh.indices?.length ?? count;
    for (let first: number = 0; first < corners; first += 3) {
      const a: number = mesh.indices?.[first] ?? first;
      const b: number = mesh.indices?.[first + 1] ?? first + 1;
      const c: number = mesh.indices?.[first + 2] ?? first + 2;
      const oa: string | null = vertexOwner[a] ?? null;
      const ob: string | null = vertexOwner[b] ?? null;
      const oc: string | null = vertexOwner[c] ?? null;
      if (oa !== null && oa === ob && oa === oc) {
        const da = vertexDistances[a]!;
        const db = vertexDistances[b]!;
        const dc = vertexDistances[c]!;
        let least: number = Infinity;
        for (let s: number = 0; s < da.length; ++s)
          least = Math.min(least, Math.max(da[s]!, db[s]!, dc[s]!));
        record(oa, least);
      } else {
        for (const corner of [a, b, c]) {
          const owner: string | null = vertexOwner[corner] ?? null;
          if (owner === null) continue;
          const distances = vertexDistances[corner]!;
          let least: number = Infinity;
          for (const d of distances) least = Math.min(least, d);
          record(owner, least);
        }
      }
    }
    return partLost;
  }
}

/** Bound the distance of a rigid part's surface from the nearest of some solids. */
export function partOutside(
  part: IAutoMovieModelPart,
  toLink: IAutoMovieRigidTransform,
  solids: readonly IOutside[],
): number {
  if (solids.length === 0) return Infinity;
  const mesh: IAutoMovieMesh =
    AutoMovieGeometryPrimitiveMeshingOperations.realizeGeometry(part.geometry).mesh;
  const count: number = mesh.positions.length / 3;
  const scale: IAutoMovieVector3 = part.transform?.scale ?? { x: 1, y: 1, z: 1 };
  const place = AutoMovieGeometryRigidTransform.preparePoint(
    part.transform === null
      ? toLink
      : AutoMovieGeometryRigidTransform.prepareCompose(toLink)(
          rigidFrame(part.transform),
        ),
  );
  const outside: readonly Float64Array[] = solids.map(
    () => new Float64Array(count),
  );
  for (let vertex: number = 0; vertex < count; ++vertex) {
    const point: IAutoMovieVector3 = place({
      x: mesh.positions[3 * vertex]! * scale.x,
      y: mesh.positions[3 * vertex + 1]! * scale.y,
      z: mesh.positions[3 * vertex + 2]! * scale.z,
    });
    for (const [index, solid] of solids.entries())
      outside[index]![vertex] = solid.distance(point);
  }
  const corners: number = mesh.indices?.length ?? count;
  let most: number = 0;
  for (let first: number = 0; first < corners; first += 3) {
    const [a, b, c] = [first, first + 1, first + 2].map(
      (index): number => mesh.indices?.[index] ?? index,
    );
    let least: number = Infinity;
    for (const far of outside)
      least = Math.min(least, Math.max(far[a!]!, far[b!]!, far[c!]!));
    most = Math.max(most, least);
  }
  return most;
}

/** Prepare convex outside-distance functions for each link of a rig. */
export function linkSolids(
  links: readonly IAutoMovieRigLink[],
): ReadonlyMap<string, readonly IOutside[]> {
  return new Map(
    links.map((link) => [
      link.id,
      link.solids.flatMap((solid): readonly IOutside[] => {
        const distance = prepareOutside(solid);
        return distance === null ? [] : [{ id: solid.id, distance }];
      }),
    ]),
  );
}

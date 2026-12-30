import type {
  IAutoMovieMesh,
  IAutoMovieMeshSkin,
  IAutoMovieModelPart,
  IAutoMovieRigLink,
  IAutoMovieRigidTransform,
  IAutoMovieSkinRig,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieGeometryQuaternion } from "../../math/algebra/AutoMovieGeometryQuaternion";
import { countPhysicalSources } from "../mesh-topology/physicalMeshPartition/countPhysicalSources";
import { linkPlace } from "../rig-pose/linkPlace";
import { linkTurn } from "../rig-pose/linkTurn";
import { prepareRigPoser } from "../rig-pose/prepareRigPoser";
import { inverse } from "../rigid-transforms/rigidTransform/inverse";
import { prepareCompose } from "../rigid-transforms/rigidTransform/prepareCompose";
import { preparePoint } from "../rigid-transforms/rigidTransform/preparePoint";
import { prepareRelative } from "../rigid-transforms/rigidTransform/prepareRelative";
import type { IOutsideSolid } from "./IOutsideSolid";
import type { ISkinClearance } from "./ISkinClearance";
import { partOutside } from "./partOutside";

const IDENTITY: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: AutoMovieGeometryQuaternion.identity(),
};

/**
 * Measure for each link how far a skinned or bone-attached surface stands outside its convex
 * solids, metres, from the rest mesh, skin weights, and rest frames alone.
 *
 * Each vertex of a skinned mesh belongs to the joint with the greatest positive weight; a
 * helper joint without solids walks up `skinRig` to its carrying ancestor link. When a helper
 * joint declares an explicit bind transform (`skin.binds[joint]`), the inverse bind maps into
 * the helper joint's frame and is composed with `prepareRelative(ownerFrame)(boneFrame)` to
 * land in the owning link's frame.
 *
 * Returns `Infinity` for a link that carries a surface without convex solids or a resolvable
 * rest frame, and `lost: true` when a part names a bone or joint belonging to no link.
 */
export function skinDrawn(
  links: readonly IAutoMovieRigLink[],
  bent: readonly IAutoMovieModelPart[],
  skinRig: IAutoMovieSkinRig | null,
  fallbackFrames: ReadonlyMap<string, IAutoMovieRigidTransform>,
  solidsByLink: ReadonlyMap<string, readonly IOutsideSolid[]>,
): ISkinClearance {
  const allLinks: ReadonlySet<string> = new Set(
    links.map((link: IAutoMovieRigLink): string => link.id),
  );
  const restFrames: Map<string, IAutoMovieRigidTransform> = new Map(
    fallbackFrames,
  );
  const parentOf: Map<string, string> = new Map();
  if (skinRig !== null) {
    const poser = prepareRigPoser(skinRig);
    poser.rig.links.forEach(({ id }, index: number): void => {
      restFrames.set(id, {
        position: linkPlace(poser.rest.frames, index),
        rotation: linkTurn(poser.rest.frames, index),
      });
    });
    for (const joint of skinRig.rig.joints ?? [])
      parentOf.set(joint.child, joint.parent);
  }

  /** Walk from a joint or bone id up helper parents to an owning link of `links`. */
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
      const solids: readonly IOutsideSolid[] = solidsByLink.get(owner) ?? [];
      if (solids.length === 0) {
        record(owner, Infinity);
        continue;
      }
      let toLink: IAutoMovieRigidTransform = IDENTITY;
      if (part.attachedBone !== owner) {
        const boneFrame: IAutoMovieRigidTransform | undefined = restFrames.get(
          part.attachedBone,
        );
        const ownerFrame: IAutoMovieRigidTransform | undefined =
          restFrames.get(owner);
        if (boneFrame === undefined || ownerFrame === undefined) {
          record(owner, Infinity);
          continue;
        }
        toLink = prepareRelative(ownerFrame)(boneFrame);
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
    const scale: IAutoMovieVector3 = part.transform?.scale ?? {
      x: 1,
      y: 1,
      z: 1,
    };
    const partToModel:
      | ((point: IAutoMovieVector3) => IAutoMovieVector3)
      | null =
      part.transform === null
        ? null
        : preparePoint(asRigidFrame(part.transform));

    const owners: (string | null)[] = [];
    const ownerSolids: (readonly IOutsideSolid[])[] = [];
    const toLinkOf: (
      | ((point: IAutoMovieVector3) => IAutoMovieVector3)
      | null
    )[] = [];
    let partLost: boolean = false;
    let maxSolidCount: number = 0;
    for (let joint: number = 0; joint < skin.joints.length; ++joint) {
      const jointId: string = skin.joints[joint]!;
      const owner: string | null = resolveLink(jointId);
      owners.push(owner);
      if (owner === null) {
        ownerSolids.push([]);
        toLinkOf.push(null);
        continue;
      }
      const solids: readonly IOutsideSolid[] = solidsByLink.get(owner) ?? [];
      ownerSolids.push(solids);
      if (solids.length > maxSolidCount) maxSolidCount = solids.length;
      if (skin.binds?.[joint] !== undefined) {
        const invBind: IAutoMovieRigidTransform = inverse(
          asRigidFrame(skin.binds[joint]!),
        );
        if (jointId === owner) {
          toLinkOf.push(preparePoint(invBind));
        } else {
          const boneFrame: IAutoMovieRigidTransform | undefined =
            restFrames.get(jointId);
          const ownerFrame: IAutoMovieRigidTransform | undefined =
            restFrames.get(owner);
          if (boneFrame === undefined || ownerFrame === undefined) {
            toLinkOf.push(null);
          } else {
            const jointToOwner: IAutoMovieRigidTransform =
              prepareRelative(ownerFrame)(boneFrame);
            toLinkOf.push(preparePoint(prepareCompose(jointToOwner)(invBind)));
          }
        }
      } else {
        const ownerFrame: IAutoMovieRigidTransform | undefined =
          restFrames.get(owner);
        toLinkOf.push(
          ownerFrame === undefined ? null : preparePoint(inverse(ownerFrame)),
        );
      }
    }

    // Two helper binds can feed one link. Keep the joint for each measured row.
    // An ordinary array also rejects incomplete XYZ rows instead of truncating.
    const vertexJoint: number[] = new Array<number>(count).fill(-1);
    const { physicalVertices, positions } = mesh;
    const representatives: Uint32Array | null = physicalRows();
    const distStride: number = Math.max(1, maxSolidCount);
    const vertexDistances: Float64Array = new Float64Array(count * distStride);
    const raw: { x: number; y: number; z: number } = { x: 0, y: 0, z: 0 };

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
      if (far.get(owner) === Infinity) continue;
      const solids: readonly IOutsideSolid[] = ownerSolids[bestJoint]!;
      const toLink = toLinkOf[bestJoint] ?? null;
      if (solids.length === 0 || toLink === null) {
        record(owner, Infinity);
        continue;
      }
      vertexJoint[vertex] = bestJoint;
      const rowOffset: number = vertex * distStride;
      const start: number = 3 * vertex;
      if (representatives !== null) {
        const previous: number = measuredCopy(representatives, vertex);
        if (previous >= 0) {
          const prior: number = previous * distStride;
          for (let s: number = 0; s < solids.length; ++s)
            vertexDistances[rowOffset + s] = vertexDistances[prior + s]!;
          continue;
        }
      }
      raw.x = positions[start]! * scale.x;
      raw.y = positions[start + 1]! * scale.y;
      raw.z = positions[start + 2]! * scale.z;
      const local: IAutoMovieVector3 = toLink(
        partToModel === null ? raw : partToModel(raw),
      );
      for (let s: number = 0; s < solids.length; ++s) {
        vertexDistances[rowOffset + s] = solids[s]!.distance(local);
      }
    }

    const corners: number = mesh.indices?.length ?? count;
    for (let first: number = 0; first < corners; first += 3) {
      const a: number = mesh.indices?.[first] ?? first;
      const b: number = mesh.indices?.[first + 1] ?? first + 1;
      const c: number = mesh.indices?.[first + 2] ?? first + 2;
      const oa: string | null = owners[vertexJoint[a]!] ?? null;
      const ob: string | null = owners[vertexJoint[b]!] ?? null;
      const oc: string | null = owners[vertexJoint[c]!] ?? null;
      if (oa !== null && oa === ob && oa === oc) {
        const existing: number | undefined = far.get(oa);
        const currentMost: number = existing ?? 0;
        if (currentMost === Infinity) continue;
        const solidCount: number = ownerSolids[vertexJoint[a]!]!.length;
        const offA: number = a * distStride;
        const offB: number = b * distStride;
        const offC: number = c * distStride;
        let least: number = Infinity;
        for (let s: number = 0; s < solidCount; ++s) {
          const da: number = vertexDistances[offA + s]!;
          const db: number = vertexDistances[offB + s]!;
          const dc: number = vertexDistances[offC + s]!;
          const triMax: number = da > db
            ? da > dc
              ? da
              : dc
            : db > dc
              ? db
              : dc;
          if (triMax < least) {
            least = triMax;
            if (least <= currentMost) break;
          }
        }
        if (existing === undefined || least > currentMost) far.set(oa, least);
      } else {
        for (let k: number = 0; k < 3; ++k) {
          const corner: number = k === 0 ? a : k === 1 ? b : c;
          const owner: string | null = k === 0 ? oa : k === 1 ? ob : oc;
          if (owner === null) continue;
          const existing: number | undefined = far.get(owner);
          const currentMost: number = existing ?? 0;
          if (currentMost === Infinity) continue;
          const solidCount: number = ownerSolids[vertexJoint[corner]!]!.length;
          const off: number = corner * distStride;
          let least: number = Infinity;
          for (let s: number = 0; s < solidCount; ++s) {
            const d: number = vertexDistances[off + s]!;
            if (d < least) {
              least = d;
              if (least <= currentMost) break;
            }
          }
          if (existing === undefined || least > currentMost)
            far.set(owner, least);
        }
      }
    }
    return partLost;

    /** Allocate one representative per physical point only for a smaller source table. */
    function physicalRows(): Uint32Array | null {
      if (
        physicalVertices === undefined ||
        physicalVertices.vertices.length !== count ||
        physicalVertices.sources.length >= count
      ) return null;
      let valid: boolean = true;
      const size: number | null = countPhysicalSources(physicalVertices.sources, () => {
        valid = false;
      });
      return valid && size !== null && size < count ? new Uint32Array(size) : null;
    }

    /** A shared source suggests a copy. Its bind and rest coordinates must agree exactly. */
    function measuredCopy(rows: Uint32Array, vertex: number): number {
      const source: number | null = physicalVertices!.vertices[vertex]!;
      if (source === null) return -1;
      const row: number | undefined = rows[source];
      if (row === undefined) return -1;
      if (row === 0) {
        // One-based row numbers fit because vertices is an aligned JS array.
        rows[source] = vertex + 1;
        return -1;
      }
      const previous: number = row - 1;
      const a: number = 3 * previous;
      const b: number = 3 * vertex;
      return vertexJoint[previous] === vertexJoint[vertex] &&
        Object.is(positions[a], positions[b]) &&
        Object.is(positions[a + 1], positions[b + 1]) &&
        Object.is(positions[a + 2], positions[b + 2])
        ? previous
        : -1;
    }
  }
}

function asRigidFrame(
  frame: Pick<IAutoMovieTransform, "translation" | "rotation">,
): IAutoMovieRigidTransform {
  return { position: frame.translation, rotation: frame.rotation };
}

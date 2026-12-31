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

/** A corner of a shared triangle in the frame of a link that does not own the corner. */
interface ISharedCorner {
  readonly local: IAutoMovieVector3;
  /** Distance outside each solid of the link, metres. Negative until it is measured. */
  readonly distances: Float64Array;
}

/**
 * Bound for each link how far a skinned or bone-attached surface stands outside its convex
 * solids, metres, from the rest mesh, skin weights, and rest frames alone.
 *
 * Each vertex of a skinned mesh belongs to the joint with the greatest positive weight; a
 * helper joint without solids walks up `skinRig` to its carrying ancestor link. When a helper
 * joint declares an explicit bind transform (`skin.binds[joint]`), the inverse bind maps into
 * the helper joint's frame and is composed with `prepareRelative(ownerFrame)(boneFrame)` to
 * land in the owning link's frame.
 *
 * A triangle counts whole for every link that owns one of its corners. Its bound is the least,
 * over the solids of that link, of the greatest distance of the three corners at rest. Distance
 * to a convex solid is convex over a triangle, so no point of the triangle stands farther out.
 * A corner of another link, or of none, is placed by the rest frame of the link it is measured
 * for. The bound holds at rest and says nothing about a bent pose.
 *
 * Returns `Infinity` for a link that carries a surface without convex solids or a resolvable
 * rest frame, or a triangle with a missing corner, and `lost: true` when a part names a bone or
 * joint belonging to no link.
 *
 * @param linkOfPart The link that carries each rigid part. A skin with `binds` names its joints
 *   by these parts.
 */
export function skinDrawn(
  links: readonly IAutoMovieRigLink[],
  bent: readonly IAutoMovieModelPart[],
  skinRig: IAutoMovieSkinRig | null,
  fallbackFrames: ReadonlyMap<string, IAutoMovieRigidTransform>,
  solidsByLink: ReadonlyMap<string, readonly IOutsideSolid[]>,
  linkOfPart: ReadonlyMap<string, string> = new Map(),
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
      const carrier: string | undefined =
        skin.binds === undefined ? undefined : linkOfPart.get(jointId);
      const owner: string | null = resolveLink(carrier ?? jointId);
      owners.push(owner);
      if (owner === null) {
        ownerSolids.push([]);
        toLinkOf.push(null);
        continue;
      }
      const solids: readonly IOutsideSolid[] = solidsByLink.get(owner) ?? [];
      ownerSolids.push(solids);
      if (solids.length > maxSolidCount) maxSolidCount = solids.length;
      // A rigid part rests on its link, so the rest frame of the link places its surface.
      if (carrier === undefined && skin.binds?.[joint] !== undefined) {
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

    /** The rest place of a vertex in the model, valid until the next call. */
    function modelPoint(vertex: number): IAutoMovieVector3 {
      raw.x = positions[3 * vertex]! * scale.x;
      raw.y = positions[3 * vertex + 1]! * scale.y;
      raw.z = positions[3 * vertex + 2]! * scale.z;
      return partToModel === null ? raw : partToModel(raw);
    }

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
      if (representatives !== null) {
        const previous: number = measuredCopy(representatives, vertex);
        if (previous >= 0) {
          const prior: number = previous * distStride;
          for (let s: number = 0; s < solids.length; ++s)
            vertexDistances[rowOffset + s] = vertexDistances[prior + s]!;
          continue;
        }
      }
      const local: IAutoMovieVector3 = toLink(modelPoint(vertex));
      for (let s: number = 0; s < solids.length; ++s) {
        vertexDistances[rowOffset + s] = solids[s]!.distance(local);
      }
    }

    const sharedCorners: Map<number, ISharedCorner> = new Map();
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
        const triangle: readonly number[] = [a, b, c];
        const holders: readonly (string | null)[] = [oa, ob, oc];
        for (let k: number = 0; k < 3; ++k) {
          const owner: string | null = holders[k]!;
          if (owner === null || holders.indexOf(owner) < k) continue;
          const existing: number | undefined = far.get(owner);
          const currentMost: number = existing ?? 0;
          if (currentMost === Infinity) continue;
          const least: number = sharedOutside(
            triangle,
            holders,
            owner,
            vertexJoint[triangle[k]!]!,
            currentMost,
          );
          if (existing === undefined || least > currentMost)
            far.set(owner, least);
        }
      }
    }
    return partLost;

    /**
     * Bound a whole shared triangle outside the solids of one of its links, metres.
     *
     * Reads the corners that the link owns first. A solid that they already put at the least
     * bound or farther needs no distance of the other corners. Ends at the first bound that is
     * at most `enough`, which cannot raise the offset of the link.
     */
    function sharedOutside(
      triangle: readonly number[],
      holders: readonly (string | null)[],
      owner: string,
      joint: number,
      enough: number,
    ): number {
      const solidCount: number = ownerSolids[joint]!.length;
      let least: number = Infinity;
      for (let s: number = 0; s < solidCount; ++s) {
        let most: number = 0;
        for (let k: number = 0; k < 3; ++k)
          if (holders[k] === owner)
            most = Math.max(most, vertexDistances[triangle[k]! * distStride + s]!);
        for (let k: number = 0; k < 3 && most < least; ++k)
          if (holders[k] !== owner)
            most = Math.max(most, sharedDistance(triangle[k]!, joint, s));
        if (most < least) {
          least = most;
          if (least <= enough) break;
        }
      }
      return least;
    }

    /**
     * Measure a corner outside a solid of a link that does not own it, metres. Triangles and
     * copies of one physical point share the distance. A missing corner is `Infinity` away.
     */
    function sharedDistance(vertex: number, joint: number, s: number): number {
      if (positions[3 * vertex + 2] === undefined) return Infinity;
      const row: number = firstCopy(vertex);
      const key: number = row * skin.joints.length + joint;
      let corner: ISharedCorner | undefined = sharedCorners.get(key);
      if (corner === undefined) {
        corner = {
          local: toLinkOf[joint]!(modelPoint(row)),
          distances: new Float64Array(ownerSolids[joint]!.length).fill(-1),
        };
        sharedCorners.set(key, corner);
      }
      const known: number = corner.distances[s]!;
      if (known >= 0) return known;
      const distance: number = ownerSolids[joint]![s]!.distance(corner.local);
      corner.distances[s] = distance;
      return distance;
    }

    /** The measured copy of a vertex at exactly its place, or the vertex itself. */
    function firstCopy(vertex: number): number {
      const source: number | null =
        representatives === null ? null : physicalVertices!.vertices[vertex]!;
      const row: number = source === null ? 0 : representatives![source] ?? 0;
      return row > 0 && samePlace(row - 1, vertex) ? row - 1 : vertex;
    }

    function samePlace(first: number, second: number): boolean {
      const a: number = 3 * first;
      const b: number = 3 * second;
      return Object.is(positions[a], positions[b]) &&
        Object.is(positions[a + 1], positions[b + 1]) &&
        Object.is(positions[a + 2], positions[b + 2]);
    }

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
      return vertexJoint[previous] === vertexJoint[vertex] &&
        samePlace(previous, vertex)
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

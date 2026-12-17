import type {
  IAutoMovieHumanAppearance,
  IAutoMovieMesh,
} from "@automovie/interface";
import type { IAutoMovieRenderModelInstance } from "@automovie/render";
import * as THREE from "three";

import type { IHumanLashMesh } from "../../../internal/eyelashes/IHumanLashMesh";
import type { IHumanLashOutcome } from "../../../internal/eyelashes/IHumanLashOutcome";
import type { IHumanLashProfile } from "../../../internal/eyelashes/IHumanLashProfile";
import type { IHumanLashSet } from "../../../internal/eyelashes/IHumanLashSet";
import type { IHumanLashShafts } from "../../../internal/eyelashes/IHumanLashShafts";
import type { IHumanLashSkin } from "../../../internal/eyelashes/IHumanLashSkin";
import { prepareHumanEyelashes } from "../../../internal/eyelashes/prepareHumanEyelashes";
import { prepareHumanLashMesh } from "../../../internal/eyelashes/prepareHumanLashMesh";
import { readPreparedMeshBuffers } from "../../../internal/skin-rig/archive/readPreparedMeshBuffers";
import type { IHumanHairMaterials } from "../hair-material/IHumanHairMaterials";
import { prepareHumanHairMaterials } from "../hair-material/prepareHumanHairMaterials";
import { prepareHumanDrawSource } from "../prepareHumanDrawSource";
import type { IHumanLashMount } from "./IHumanLashMount";

/**
 * Draw authored lashes on one live instance and pose them on its drawn skin.
 *
 * Each side is one mesh in the model root, which draws the body's own frame.
 * `update` reads the drawn positions of the roots' vertices, including
 * skinning, contact and every morph the renderer applies, through
 * `getVertexPosition` on the piece that draws each vertex, then samples and
 * rewrites the side's buffers in place. Colour borrows one direct hair
 * surface per dye; geometry never depends on it. The rows sample the prepared
 * rest skin, so any change of the instance's rest shape or of the skin's
 * generation retires the mount. Contact may give a piece its own copy of the
 * same vertices, which the mount keeps reading.
 *
 * @param skin The prepared skin the instance draws.
 * @param instance The live instance, at its prepared rest shape.
 * @returns The mount.
 * @throws {Error} For a disposed or reshaped instance, a body that is not
 *   skinned, or drawn pieces that do not match the prepared skin.
 */
export function prepareHumanLashMount(
  skin: IHumanLashSkin,
  instance: IAutoMovieRenderModelInstance,
  readSource = prepareHumanDrawSource(),
): IHumanLashMount {
  if (instance.disposed)
    throw new Error("The render instance has been disposed.");
  if (instance.shapeRevision !== 0)
    throw new Error("Lashes need the instance's prepared rest shape.");
  const body: THREE.Object3D | undefined = instance.model.parts.get("body");
  if (!(body instanceof
    THREE.SkinnedMesh))
    throw new Error("Lashes need a skinned body part.");
  const bodyMesh: IAutoMovieMesh = skin.bodyMesh;
  const count: number = (readPreparedMeshBuffers(bodyMesh)?.positions ??
    bodyMesh.positions).length /
    3;
  // Morph regions keep the body's identity local transform, so every piece reads in one frame.
  const pieces: THREE.SkinnedMesh[] = [body, ...body.children].filter(
    (part: THREE.Object3D): part is THREE.SkinnedMesh => part instanceof THREE.SkinnedMesh &&
      (part === body || part.userData.automovieMorphRegion === true),
  );
  // Each piece's vertex mapping and count, which a contact copy shares.
  const sources: unknown[] = pieces.map((piece: THREE.SkinnedMesh): unknown =>
    readSource(piece.geometry),
  );
  const counts: number[] = pieces.map(
    (piece: THREE.SkinnedMesh): number => piece.geometry.getAttribute("position").count,
  );
  const revision: string = skin.revision;
  const pieceOf: Int32Array = new Int32Array(count).fill(-1);
  const localOf: Int32Array = new Int32Array(count);
  pieces.forEach((piece: THREE.SkinnedMesh, index: number): void => {
    const source: unknown = readSource(piece.geometry);
    if (source !== undefined && !(source instanceof Int32Array))
      throw new Error("The drawn body has an invalid vertex mapping.");
    const rows: Int32Array | undefined = source instanceof Int32Array ? source : undefined;
    const drawn: number = piece.geometry.getAttribute("position").count;
    if (rows === undefined ? drawn !== count : rows.length !== drawn)
      throw new Error("The drawn body does not match the prepared skin.");
    for (let i: number = 0; i < drawn; ++i) {
      const row: number = rows === undefined ? i : rows[i]!;
      if (!(row >= 0 && row < count))
        throw new Error("The drawn body does not match the prepared skin.");
      pieceOf[row] = index;
      localOf[row] = i;
    }
  });
  const profile: IHumanLashProfile = { margins: 0, rows: 0, sets: 0 };
  const reader: ReturnType<typeof prepareHumanEyelashes> = prepareHumanEyelashes(
    skin,
    profile,
  );
  const materials: IHumanHairMaterials = prepareHumanHairMaterials();
  const positions: Float64Array = new Float64Array(3 * count);
  const point: THREE.Vector3 = new THREE.Vector3();
  const drawn: Map<"left" | "right", IDrawnSide> = new Map();
  let disposed: boolean = false;

  function check(): void {
    if (disposed) throw new Error("The lash mount has been disposed.");
    if (instance.disposed)
      throw new Error("The render instance has been disposed.");
    if (skin.revision !== revision || skin.bodyMesh !== bodyMesh)
      throw new Error("Stale lash skin generation");
    if (instance.shapeRevision !== 0)
      throw new Error("The instance's rest shape changed after mounting.");
    if (pieces.some((piece: THREE.SkinnedMesh, index: number): boolean =>
      readSource(piece.geometry) !== sources[index] ||
      piece.geometry.getAttribute("position").count !== counts[index]))
      throw new Error("The drawn body no longer matches the prepared skin.");
  }

  function release(side: "left" | "right"): void {
    const entry: IDrawnSide | undefined = drawn.get(side);
    if (entry === undefined) return;
    entry.object.removeFromParent();
    entry.object.geometry.dispose();
    drawn.delete(side);
  }

  return {
    profile,
    positions,
    apply(
      pair: IAutoMovieHumanAppearance["lashPair"] | undefined,
      representation: "tube" | "ribbon",
    ): IHumanLashOutcome {
      check();
      const outcome: IHumanLashOutcome = reader(pair);
      for (const side of ["left", "right"] as const) {
        const set: IHumanLashSet | undefined = outcome.value.find(
          (entry: IHumanLashSet): boolean => entry.side === side,
        );
        if (set === undefined) {
          release(side);
          continue;
        }
        const material: THREE.MeshPhysicalMaterial = materials.shaft(set.color);
        const prior: IDrawnSide | undefined = drawn.get(side);
        if (
          prior !== undefined && prior.set.rows === set.rows && prior.mesh.representation === representation
        ) {
          prior.set = set;
          prior.object.material = material;
          continue;
        }
        release(side);
        const mesh: IHumanLashMesh = prepareHumanLashMesh(set, representation);
        const geometry: THREE.BufferGeometry = new THREE.BufferGeometry();
        geometry.setAttribute(
          "position", new THREE.BufferAttribute(mesh.positions, 3).setUsage(THREE.DynamicDrawUsage),
        );
        geometry.setAttribute(
          "normal", new THREE.BufferAttribute(mesh.normals, 3).setUsage(THREE.DynamicDrawUsage),
        );
        geometry.setAttribute("uv", new THREE.BufferAttribute(mesh.uvs, 2));
        geometry.setIndex(new THREE.BufferAttribute(mesh.indices, 1));
        const object: THREE.Mesh<THREE.BufferGeometry, THREE.MeshPhysicalMaterial> =
          new THREE.Mesh(geometry, material);
        object.name = `lashes.${side}.${representation}`;
        object.castShadow = true;
        object.receiveShadow = true;
        // Unposed buffers are empty until `update`, so draw nothing until then.
        object.visible = false;
        instance.model.object.add(object);
        drawn.set(side, {
          set,
          mesh,
          object,
          shafts: {
            points: new Float64Array(3 * (set.segments + 1) * set.count),
            planes: new Float64Array(6 * set.count),
          },
        });
      }
      return outcome;
    },
    update(): void {
      check();
      for (const entry of drawn.values()) {
        for (const vertex of entry.set.vertices) {
          const piece: THREE.SkinnedMesh | undefined = pieces[pieceOf[vertex]!];
          if (piece === undefined)
            throw new Error("A lash root has no drawn skin.");
          piece.getVertexPosition(localOf[vertex]!, point);
          positions[3 * vertex] = point.x;
          positions[3 * vertex + 1] = point.y;
          positions[3 * vertex + 2] = point.z;
        }
        entry.set.sample(positions, entry.shafts);
        entry.mesh.write(entry.shafts);
        const geometry: THREE.BufferGeometry = entry.object.geometry;
        geometry.getAttribute("position").needsUpdate = true;
        geometry.getAttribute("normal").needsUpdate = true;
        geometry.computeBoundingSphere();
        entry.object.visible = true;
      }
    },
    read(side: "left" | "right"): IHumanLashMount.IDrawn | undefined {
      const entry: IDrawnSide | undefined = drawn.get(side);
      return entry === undefined ? undefined : { set: entry.set, shafts: entry.shafts };
    },
    dispose(): void {
      if (disposed) return;
      disposed = true;
      release("left");
      release("right");
      materials.dispose();
    },
  };
}

/** One side's draw state. */
interface IDrawnSide {
  /** The set last applied, sharing `mesh`'s rows. */
  set: IHumanLashSet;

  /** The buffers the object draws. */
  mesh: IHumanLashMesh;

  /** The drawn object. */
  object: THREE.Mesh<THREE.BufferGeometry, THREE.MeshPhysicalMaterial>;

  /** The last posed shafts. */
  shafts: IHumanLashShafts;
}

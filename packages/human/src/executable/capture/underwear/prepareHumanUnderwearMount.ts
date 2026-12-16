import { AutoMovieArchetypeUnderwear } from "@automovie/archetypes";
import type {
  IAutoMovieGarmentWearer,
  IAutoMovieHumanPreparedSkin,
  IAutoMovieHumanUnderwear,
} from "@automovie/interface";
import type { IAutoMovieRenderModelInstance } from "@automovie/render";
import * as THREE from "three";

import { readPreparedMeshBuffers } from "../../../internal/skin-rig/archive/readPreparedMeshBuffers";

/** Bind the inspection shells to the actual rendered skin, including corrective morphs. */
export function prepareHumanUnderwearMount(
  skin: IAutoMovieHumanPreparedSkin,
  instance: IAutoMovieRenderModelInstance,
  choice: IAutoMovieHumanUnderwear,
): { update(): void; dispose(): void } {
  const body: THREE.Object3D | undefined = instance.model.parts.get("body");
  if (!(body instanceof THREE.SkinnedMesh)) throw new Error("Missing skinned wearer.");
  const data: ReturnType<typeof readPreparedMeshBuffers> = readPreparedMeshBuffers(skin.bodyMesh);
  const positions: ArrayLike<number> = data?.positions ?? skin.bodyMesh.positions;
  const indices: ArrayLike<number> | null = data?.indices ?? skin.bodyMesh.indices;
  if (!indices) throw new Error("Expected indexed wearer surface.");
  // A wrist or digit join can cross the waist band without belonging to it.
  const allowed: boolean[] = skin.owners.map((name: string): boolean =>
    /^(?:trunk|(?:band\.)?(?:leg|breast)|root\.arm)(?:\.mirror)?$/u.test(name),
  );
  const { physicalVertices } = skin.bodyMesh;
  const wearer: IAutoMovieGarmentWearer = {
    positions,
    indices,
    ...(physicalVertices === undefined ? {} : { physicalVertices }),
    joints: Object.fromEntries(skin.restBones.map(
      (bone: (typeof skin.restBones)[number]) => [bone.bone, bone.worldPosition],
    )),
    accepts: (i: number): boolean => allowed[skin.coordinates[i * 3]!] === true,
  };
  const shells: AutoMovieArchetypeUnderwear.IShell[] = AutoMovieArchetypeUnderwear.prepare(wearer, choice);
  const scratch: Float64Array = new Float64Array(Math.max(0, ...shells.map(
    (shell: AutoMovieArchetypeUnderwear.IShell): number => shell.positions.length,
  )));
  const pieces: THREE.SkinnedMesh[] = [body, ...body.children].filter(
    (part: THREE.Object3D): part is THREE.SkinnedMesh => part instanceof THREE.SkinnedMesh &&
      (part === body || part.userData.automovieMorphRegion === true),
  );
  const partAt: Int32Array = new Int32Array(positions.length / 3).fill(-1);
  const local: Int32Array = new Int32Array(partAt.length);
  pieces.forEach((part: THREE.SkinnedMesh, index: number): void => {
    const source: unknown = part.geometry.userData.automovieSourceVertices;
    const count: number = part.geometry.getAttribute("position").count;
    if (source !== undefined && (!(source instanceof Int32Array) || source.length !== count))
      throw new Error("Invalid garment region mapping.");
    for (let i: number = 0; i < count; ++i) {
      const row: number = source?.[i] ?? i;
      partAt[row] = index;
      local[row] = i;
    }
  });
  const draws = shells.map((shell: AutoMovieArchetypeUnderwear.IShell) => {
    const geometry: THREE.BufferGeometry = new THREE.BufferGeometry();
    geometry.setIndex(shell.indices);
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(shell.positions, 3).setUsage(THREE.DynamicDrawUsage));
    geometry.setAttribute("color", new THREE.Float32BufferAttribute(shell.colors, 3));
    const mesh: THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial> = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({
      vertexColors: true, roughness: 0.88, side: THREE.DoubleSide,
    }));
    mesh.name = "underwear." + shell.name;
    mesh.visible = false;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return { shell, mesh };
  });
  for (const { mesh } of draws) instance.model.object.add(mesh);
  const point: THREE.Vector3 = new THREE.Vector3();
  const other: THREE.Vector3 = new THREE.Vector3();
  function read(row: number, out: THREE.Vector3): void {
    const part: THREE.SkinnedMesh | undefined = pieces[partAt[row]!];
    if (!part) throw new Error("Missing garment vertex binding.");
    part.getVertexPosition(local[row]!, out);
  }
  return {
    update(): void {
      for (const { mesh } of draws) mesh.visible = false;
      for (const { shell, mesh } of draws) {
        for (let i: number = 0; i < shell.sources.length; ++i) {
          read(shell.sources[i]!, point);
          if (shell.blends[i] !== 0) {
            read(shell.partners[i]!, other);
            point.lerp(other, shell.blends[i]!);
          }
          point.toArray(shell.positions, i * 3);
        }
        AutoMovieArchetypeUnderwear.offset(shell, scratch);
        const attribute: THREE.BufferAttribute | THREE.InterleavedBufferAttribute = mesh.geometry.getAttribute("position");
        attribute.array.set(shell.positions);
        attribute.needsUpdate = true;
        mesh.geometry.computeVertexNormals();
        mesh.geometry.computeBoundingSphere();
      }
      for (const { mesh } of draws) mesh.visible = true;
    },
    dispose(): void {
      for (const { mesh } of draws) {
        mesh.removeFromParent();
        mesh.geometry.dispose();
        mesh.material.dispose();
      }
    },
  };
}

import type {
  IAutoMovieHumanPreparedSkin,
  IAutoMovieHumanScalpHair,
  IAutoMovieMesh,
} from "@automovie/interface";
import * as THREE from "three";

import { prepareHumanScalpSurface } from "../../../internal/hair-surface/prepareHumanScalpSurface";
import type { IHumanScalpBinding } from "../../../internal/hair-surface/IHumanScalpBinding";
import { type IHumanScalpHair, prepareHumanScalpHair } from "../../../internal/scalp-hair";
import type { IHumanHairMaterials } from "../hair-material/IHumanHairMaterials";
import { prepareHumanHairMaterials } from "../hair-material/prepareHumanHairMaterials";

/**
 * Register one authored 18 mm crop on an immutable generated rest head.
 * The mount matrix takes figure metres into the neutral joint frame once.
 * Rigid motion then follows the rendered head, including the neck chain.
 * Keep at most one buffer set per requested representation, across dyes.
 */
export function prepareHumanHairMount(
  skin: Pick<IAutoMovieHumanPreparedSkin, "bodyMesh" | "coordinates" | "owners" | "restBones" | "revision">,
  root: THREE.Object3D,
  head: THREE.Object3D,
): {
  apply(hair: IAutoMovieHumanScalpHair | undefined, representation: "direct" | "cards"): void;
  dispose(): void;
} {
  const revision: string = skin.revision;
  const local: THREE.Matrix4 = head.matrixWorld.clone().invert().multiply(root.matrixWorld);
  const materials: IHumanHairMaterials = prepareHumanHairMaterials();
  const buffers: Map<string, THREE.BufferGeometry> = new Map();
  let crop: IHumanScalpHair | null = null;
  let mesh: THREE.Mesh | undefined;
  let bytes: number = 0;
  let disposed: boolean = false;
  function apply(hair: IAutoMovieHumanScalpHair | undefined, representation: "direct" | "cards"): void {
    if (disposed || revision !== skin.revision)
      throw new Error("Retired scalp generation.");
    if (hair === undefined || hair.length === 0) {
      mesh?.removeFromParent();
      return;
    }
    if (hair.style !== "crop" || hair.length !== 18 || hair.hairline !== "round" || hair.curl !== "I")
      throw new RangeError("This comparison requires the straight round 18 mm crop.");
    const start: number = performance.now();
    if (crop === null) {
      // Authored styling in degrees from the superior ray at forehead,
      // temples and nape. The generated cranial wall sets every radius.
      const degree: number = Math.PI / 180;
      const boundary: (a: number) => number = (a: number): number => (70 - 32 * Math.cos(a)) * degree;
      // The guide snapshot outlives the temporary triangle hierarchy.
      // Its generation token is sufficient after all contacts are read.
      let surface: IHumanScalpBinding | undefined = prepareHumanScalpSurface(skin, "trunk", boundary);
      crop = prepareHumanScalpHair({
        generation: surface.generation,
        sample: (a: number, t: number): ReturnType<IHumanScalpBinding["sample"]> => surface!.sample(a, t),
      }, hair, {
        rings: 24, sectors: 128, width: 0.018, rise: 25 * degree,
        sweep: { boundary, minimumRise: 4 * degree, turn: 30 * degree, spread: 50 * degree },
      });
      surface = undefined;
      if (crop === null) throw new Error("Expected a nonempty crop.");
    }
    let geometry: THREE.BufferGeometry | undefined = buffers.get(representation);
    if (geometry === undefined) {
      const data: IAutoMovieMesh = crop.create(representation);
      geometry = new THREE.BufferGeometry();
      geometry.setAttribute("position", new THREE.Float32BufferAttribute(data.positions, 3));
      geometry.setAttribute("normal", new THREE.Float32BufferAttribute(data.normals!, 3));
      geometry.setAttribute("uv", new THREE.Float32BufferAttribute(data.uvs!, 2));
      geometry.setIndex(data.indices!);
      for (const attribute of Object.values(geometry.attributes))
        bytes += attribute.array.byteLength;
      bytes += geometry.index!.array.byteLength;
      buffers.set(representation, geometry);
    }
    const material: THREE.MeshPhysicalMaterial = materials.get(hair.color, representation === "cards");
    if (mesh === undefined) {
      mesh = new THREE.Mesh(geometry, material);
      mesh.matrixAutoUpdate = false;
      mesh.matrix.copy(local);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
    } else {
      if (mesh.geometry === geometry && mesh.material === material && mesh.parent === head) return;
      mesh.geometry = geometry;
      mesh.material = material;
    }
    mesh.name = "scalp." + representation;
    if (mesh.parent !== head) head.add(mesh);
    mesh.updateMatrixWorld(true);
    console.info("human.hair.stage " + JSON.stringify({
      representation, color: hair.color, guides: crop.guides, meshes: buffers.size, bytes,
      triangles: geometry.index!.count / 3, atlas: materials.textureBytes,
      builds: materials.coverageBuilds, materials: materials.materialCount,
      milliseconds: performance.now() - start,
    }));
  }
  function dispose(): void {
    if (disposed) return;
    disposed = true;
    mesh?.removeFromParent();
    mesh = undefined;
    crop = null;
    for (const geometry of buffers.values()) geometry.dispose();
    buffers.clear();
    materials.dispose();
  }
  return { apply, dispose };
}

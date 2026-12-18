import type {
  IAutoMovieHumanPreparedSkin,
  IAutoMovieHumanScalpHair,
  IAutoMovieMesh,
} from "@automovie/interface";
import * as THREE from "three";

import {
  prepareHumanHeadHair,
  readHumanHairDetail,
  type IHumanHairDetail,
  type IHumanHairlineSkin,
  type IHumanScalpHair,
} from "../../../internal/scalp-hair";
import type { IHumanHairMaterials } from "../hair-material/IHumanHairMaterials";
import { prepareHumanHairMaterials } from "../hair-material/prepareHumanHairMaterials";
import type { IHumanHairCut } from "./IHumanHairCut";
import type { IHumanHairDraw } from "./IHumanHairDraw";
import type { IHumanHairMount } from "./IHumanHairMount";
import { detailHumanHair } from "./detailHumanHair";

/**
 * Register authored cuts on an immutable generated rest head.
 *
 * The registration takes figure metres into the head joint's rest frame,
 * so rigid motion follows the rendered head whatever its pose at mounting.
 * Each new cut indexes the cranial wall, samples its guides and releases the
 * temporary ray index, so retained memory stays at the guides and their cards.
 * At most the shown cut and one staged cut stay resident, each with one buffer
 * shared across dyes.
 *
 * @param skin Immutable prepared rest body in figure metres.
 * @param head Rendered head joint that carries the hair.
 * @param registration Figure metres into the head joint's rest frame.
 */
export function prepareHumanHairMount(
  skin: IHumanHairlineSkin & Pick<IAutoMovieHumanPreparedSkin, "restBones">,
  head: THREE.Object3D,
  registration: THREE.Matrix4,
): IHumanHairMount {
  const local: THREE.Matrix4 = registration.clone();
  const materials: IHumanHairMaterials = prepareHumanHairMaterials();
  let shown: IHumanHairCut | null = null;
  let staged: IHumanHairCut | null = null;
  let mesh: THREE.Mesh | undefined;
  let cuts: number = 0;
  let camera: number | null = null;
  let disposed: boolean = false;

  /** Draw the shown buffer at the current distance. */
  function refine(): void {
    if (mesh === undefined || shown === null) return;
    const geometry: THREE.BufferGeometry = mesh.geometry;
    const { density, width }: IHumanHairDetail =
      camera === null ? { density: 1, width: 1 } : readHumanHairDetail(camera);
    if (shown.ends === null) {
      if (density === 1) return;
      shown.ends = detailHumanHair(geometry, shown.crop);
      shown.bytes += geometry.morphAttributes.position![0]!.array.byteLength;
    }
    geometry.setDrawRange(
      0,
      shown.ends[Math.max(1, Math.floor(density * shown.ends.length)) - 1]!,
    );
    mesh.updateMorphTargets();
    mesh.morphTargetInfluences![0] = width - 1;
  }

  return {
    stage(
      hair: IAutoMovieHumanScalpHair | undefined,
      seed: number,
    ): IHumanHairDraw | null {
      if (disposed) throw new Error("The scalp mount has been disposed.");
      if (hair === undefined || hair.length === 0) return null;
      const key: string = [hair.style, hair.length, hair.curl, hair.hairline].join(" ");
      let cut: IHumanHairCut | undefined =
        shown?.key === key ? shown : staged?.key === key ? staged : undefined;
      if (cut === undefined) {
        const crop: IHumanScalpHair = prepareHumanHeadHair(skin, hair)!;
        const data: IAutoMovieMesh = crop.create();
        const geometry: THREE.BufferGeometry = new THREE.BufferGeometry();
        geometry.setAttribute("position", new THREE.Float32BufferAttribute(data.positions, 3));
        geometry.setAttribute("normal", new THREE.Float32BufferAttribute(data.normals!, 3));
        geometry.setAttribute("uv", new THREE.Float32BufferAttribute(data.uvs!, 2));
        geometry.setIndex(data.indices!);
        let bytes: number = geometry.index!.array.byteLength;
        for (const attribute of Object.values(geometry.attributes))
          bytes += attribute.array.byteLength;
        ++cuts;
        staged?.geometry.dispose();
        cut = { key, crop, geometry, ends: null, bytes };
        staged = cut;
      }
      return {
        crop: cut.crop,
        geometry: cut.geometry,
        material: materials.card(hair.color, seed),
      };
    },
    show(draw: IHumanHairDraw | null): void {
      if (disposed) throw new Error("The scalp mount has been disposed.");
      if (draw === null) {
        mesh?.removeFromParent();
        return;
      }
      const cut: IHumanHairCut | null =
        shown?.crop === draw.crop ? shown : staged?.crop === draw.crop ? staged : null;
      if (cut === null)
        throw new Error("The scalp draw is no longer held by its mount.");
      if (mesh === undefined) {
        mesh = new THREE.Mesh(draw.geometry, draw.material);
        mesh.name = "scalp.cards";
        mesh.matrixAutoUpdate = false;
        mesh.matrix.copy(local);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
      } else {
        mesh.geometry = draw.geometry;
        mesh.material = draw.material;
      }
      if (mesh.parent !== head) head.add(mesh);
      mesh.updateMatrixWorld(true);
      if (cut !== shown) {
        // Swap first, so the released buffer is no longer drawn.
        shown?.geometry.dispose();
        shown = cut;
        staged = null;
      }
      refine();
    },
    detail(distance: number | null): void {
      if (disposed) throw new Error("The scalp mount has been disposed.");
      if (distance !== null) readHumanHairDetail(distance); // refuse before keeping it
      if (distance === camera) return;
      camera = distance;
      refine();
    },
    profile: {
      get cuts(): number { return cuts; },
      get bytes(): number { return (shown?.bytes ?? 0) + (staged?.bytes ?? 0); },
      get guides(): number { return mesh?.parent === head ? shown!.crop.guides : 0; },
      get atlasBytes(): number { return materials.textureBytes; },
      get coverageBuilds(): number { return materials.coverageBuilds; },
      get materials(): number { return materials.materialCount; },
    },
    dispose(): void {
      if (disposed) return;
      disposed = true;
      mesh?.removeFromParent();
      mesh = undefined;
      const failures: unknown[] = [];
      for (const cut of [shown, staged]) {
        if (cut === null) continue;
        try { cut.geometry.dispose(); } catch (error) { failures.push(error); }
      }
      shown = null;
      staged = null;
      try { materials.dispose(); } catch (error) { failures.push(error); }
      if (failures.length !== 0)
        throw new AggregateError(failures, "Scalp resource disposal failed.");
    },
  };
}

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
 * temporary ray index, so retained memory stays at the guide frames and
 * buffers. At most the shown cut and one staged cut stay resident, each with
 * one buffer set per requested representation, shared across dyes.
 *
 * @param skin Immutable prepared rest body in figure metres.
 * @param head Rendered head joint that carries the hair.
 * @param registration Figure metres into the head joint's rest frame.
 */
export function prepareHumanHairMount(
  skin: Pick<IAutoMovieHumanPreparedSkin, "bodyMesh" | "coordinates" | "owners" | "restBones">,
  head: THREE.Object3D,
  registration: THREE.Matrix4,
): IHumanHairMount {
  const local: THREE.Matrix4 = registration.clone();
  const materials: IHumanHairMaterials = prepareHumanHairMaterials();
  let shown: IHumanHairCut | null = null;
  let staged: IHumanHairCut | null = null;
  let mesh: THREE.Mesh | undefined;
  let cuts: number = 0;
  let buffers: number = 0;
  let camera: number | null = null;
  let disposed: boolean = false;

  /** Draw the shown buffer at the current distance. */
  function refine(): void {
    if (mesh === undefined || shown === null) return;
    const geometry: THREE.BufferGeometry = mesh.geometry;
    const { density, width }: IHumanHairDetail =
      camera === null ? { density: 1, width: 1 } : readHumanHairDetail(camera);
    let ends: Uint32Array | undefined = shown.ends.get(geometry);
    if (ends === undefined) {
      if (density === 1) return;
      ends = detailHumanHair(geometry, shown.crop);
      shown.ends.set(geometry, ends);
      shown.bytes += geometry.morphAttributes.position![0]!.array.byteLength;
    }
    geometry.setDrawRange(
      0,
      ends[Math.max(1, Math.floor(density * ends.length)) - 1]!,
    );
    mesh.updateMorphTargets();
    mesh.morphTargetInfluences![0] = width - 1;
  }

  function release(cut: IHumanHairCut): void {
    for (const geometry of cut.buffers.values()) geometry.dispose();
    cut.buffers.clear();
    cut.ends.clear();
    cut.bytes = 0;
  }

  return {
    stage(
      hair: IAutoMovieHumanScalpHair | undefined,
      representation: "direct" | "cards",
    ): IHumanHairDraw | null {
      if (disposed) throw new Error("The scalp mount has been disposed.");
      if (hair === undefined || hair.length === 0) return null;
      const key: string = [hair.style, hair.length, hair.curl, hair.hairline].join(" ");
      let cut: IHumanHairCut | undefined =
        shown?.key === key ? shown : staged?.key === key ? staged : undefined;
      if (cut === undefined) {
        const crop: IHumanScalpHair = prepareHumanHeadHair(skin, hair)!;
        ++cuts;
        if (staged !== null) release(staged);
        cut = { key, crop, buffers: new Map(), ends: new Map(), bytes: 0 };
        staged = cut;
      }
      let geometry: THREE.BufferGeometry | undefined = cut.buffers.get(representation);
      if (geometry === undefined) {
        const data: IAutoMovieMesh = cut.crop.create(representation);
        geometry = new THREE.BufferGeometry();
        geometry.setAttribute("position", new THREE.Float32BufferAttribute(data.positions, 3));
        geometry.setAttribute("normal", new THREE.Float32BufferAttribute(data.normals!, 3));
        geometry.setAttribute("uv", new THREE.Float32BufferAttribute(data.uvs!, 2));
        geometry.setIndex(data.indices!);
        for (const attribute of Object.values(geometry.attributes))
          cut.bytes += attribute.array.byteLength;
        cut.bytes += geometry.index!.array.byteLength;
        cut.buffers.set(representation, geometry);
        ++buffers;
      }
      return {
        name: "scalp." + representation,
        crop: cut.crop,
        geometry,
        material: materials.get(hair.color, representation === "cards"),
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
      if (cut === null || ![...cut.buffers.values()].includes(draw.geometry))
        throw new Error("The scalp draw is no longer held by its mount.");
      if (mesh === undefined) {
        mesh = new THREE.Mesh(draw.geometry, draw.material);
        mesh.matrixAutoUpdate = false;
        mesh.matrix.copy(local);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
      } else {
        mesh.geometry = draw.geometry;
        mesh.material = draw.material;
      }
      mesh.name = draw.name;
      if (mesh.parent !== head) head.add(mesh);
      mesh.updateMatrixWorld(true);
      if (cut !== shown) {
        // Swap first, so the released buffers are no longer drawn.
        if (shown !== null) release(shown);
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
      get buffers(): number { return buffers; },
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
        try { release(cut); } catch (error) { failures.push(error); }
      }
      shown = null;
      staged = null;
      try { materials.dispose(); } catch (error) { failures.push(error); }
      if (failures.length !== 0)
        throw new AggregateError(failures, "Scalp resource disposal failed.");
    },
  };
}

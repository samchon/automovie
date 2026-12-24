import type {
  IAutoMovieHumanPreparedSkin,
  IAutoMovieHumanScalpHair,
  IAutoMovieMesh,
} from "@automovie/interface";
import { AutoMovieRenderStrands, type IAutoMovieRenderStrandsObject } from "@automovie/render";
import * as THREE from "three";

import type { IHumanHairBlend } from "../../../internal/hair-material/IHumanHairBlend";
import { blendHumanHair } from "../../../internal/hair-material/blendHumanHair";
import {
  prepareHumanHeadHair,
  readHumanHairDetail,
  widenHumanHair,
  type IHumanHairCover,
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
 * Each new cut indexes the cranial wall, grows its hairs and releases the
 * temporary ray index, so retained memory stays at the hairs and their ribbons.
 * At most the shown cut and one staged cut stay resident, each with one buffer
 * shared across single dyes. A mixture has a buffer of its own.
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
  let strands: IAutoMovieRenderStrandsObject | undefined;
  let cards: THREE.Mesh | undefined;
  let surface: ReturnType<IHumanHairMaterials["cards"]> | undefined;
  let cuts: number = 0;
  let camera: number | null = null;
  let disposed: boolean = false;

  /** Move plain arrays into a buffer. */
  function upload({ positions, normals, uvs, colors, indices }: IAutoMovieMesh): THREE.BufferGeometry {
    const geometry: THREE.BufferGeometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute("normal", new THREE.Float32BufferAttribute(normals!, 3));
    geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs!, 2));
    if (colors !== undefined) geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors!, 3));
    geometry.setIndex(Array.from(indices!));
    return geometry;
  }

  function weigh(geometry: THREE.BufferGeometry): number {
    let bytes: number = geometry.index!.array.byteLength;
    for (const attribute of Object.values(geometry.attributes)) bytes += attribute.array.byteLength;
    return bytes;
  }

  function release(cut: IHumanHairCut | null): void {
    cut?.geometry.dispose();
    cut?.cards?.geometry.dispose();
  }

  /** Draw the shown buffer at the current distance. Cards keep all of theirs. */
  function refine(): void {
    if (mesh === undefined || shown === null || shown.cards !== null) return;
    const geometry: THREE.BufferGeometry = mesh.geometry;
    const { density, width }: IHumanHairDetail =
      camera === null ? { density: 1, width: 1 } : readHumanHairDetail(camera);
    if (geometry.morphAttributes.position === undefined) {
      if (density === 1) return;
      detailHumanHair(geometry);
      shown.bytes += geometry.morphAttributes.position![0]!.array.byteLength;
    }
    const { guides }: IHumanScalpHair = shown.crop;
    geometry.setDrawRange(
      0,
      Math.max(1, Math.floor(density * guides)) * geometry.index!.count / guides,
    );
    mesh.updateMorphTargets();
    mesh.morphTargetInfluences![0] = width - 1;
    strands!.width = width;
  }

  return {
    stage(
      hair: IAutoMovieHumanScalpHair | undefined,
      seed: number,
    ): IHumanHairDraw | null {
      if (disposed) throw new Error("The scalp mount has been disposed.");
      if (hair === undefined || hair.length === 0) return null;
      const blend: IHumanHairBlend | null = blendHumanHair(hair.color, seed);
      // Single dyes share their hairs, and a mixture dyes each hair by itself.
      const key: string = JSON.stringify([{ ...hair, color: blend === null ? null : hair.color }, blend === null ? null : seed]);
      let cut: IHumanHairCut | undefined =
        shown?.key === key ? shown : staged?.key === key ? staged : undefined;
      if (cut === undefined) {
        const crop: IHumanScalpHair = prepareHumanHeadHair(skin, hair)!;
        const cover: IHumanHairCover = crop.create(blend);
        const geometry: THREE.BufferGeometry = upload(cover.ribbons);
        geometry.setAttribute(
          AutoMovieRenderStrands.OFFSET, new THREE.BufferAttribute(widenHumanHair(cover.ribbons.positions), 3),
        );
        const laid: IHumanHairCut["cards"] = cover.cards === null
          ? null
          : { geometry: upload(cover.cards.mesh), atlas: cover.cards.atlas };
        const bytes: number = weigh(geometry) + (laid === null
          ? 0
          : weigh(laid.geometry) + laid.atlas.shade.byteLength + laid.atlas.flow.byteLength);
        ++cuts;
        release(staged);
        cut = { key, crop, geometry, cards: laid, bytes };
        staged = cut;
      }
      return {
        crop: cut.crop,
        color: hair.color,
        geometry: cut.geometry,
        material: materials.strands(hair.color),
      };
    },
    show(draw: IHumanHairDraw | null): void {
      if (disposed) throw new Error("The scalp mount has been disposed.");
      if (draw === null) {
        mesh?.removeFromParent();
        cards?.removeFromParent();
        return;
      }
      const cut: IHumanHairCut | null =
        shown?.crop === draw.crop ? shown : staged?.crop === draw.crop ? staged : null;
      if (cut === null)
        throw new Error("The scalp draw is no longer held by its mount.");
      if (mesh === undefined) {
        mesh = new THREE.Mesh(draw.geometry, draw.material);
        mesh.name = "scalp.strands";
        mesh.matrixAutoUpdate = false;
        mesh.matrix.copy(local);
        // The cut's own shade already darkens the skin and the hair under it.
        mesh.castShadow = false;
        mesh.receiveShadow = true;
        strands = AutoMovieRenderStrands.bind(mesh);
      } else {
        mesh.geometry = draw.geometry;
        mesh.material = draw.material;
      }
      if (mesh.parent !== head) head.add(mesh);
      mesh.updateMatrixWorld(true);
      cards?.removeFromParent();
      surface?.dispose();
      cards = undefined;
      surface = undefined;
      if (cut.cards !== null) {
        surface = materials.cards(draw.color, cut.cards.atlas);
        cards = new THREE.Mesh(cut.cards.geometry, surface.material);
        cards.name = "scalp.cards";
        cards.matrixAutoUpdate = false;
        cards.matrix.copy(local);
        cards.castShadow = false;
        cards.receiveShadow = true;
        head.add(cards);
        cards.updateMatrixWorld(true);
      }
      if (cut !== shown) {
        // Swap first, so the released buffer is no longer drawn.
        release(shown);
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
      get materials(): number { return materials.materialCount; },
    },
    dispose(): void {
      if (disposed) return;
      disposed = true;
      mesh?.removeFromParent();
      cards?.removeFromParent();
      strands?.dispose();
      mesh = undefined;
      cards = undefined;
      const failures: unknown[] = [];
      for (const cut of [shown, staged]) {
        try { release(cut); } catch (error) { failures.push(error); }
      }
      shown = null;
      staged = null;
      try { surface?.dispose(); } catch (error) { failures.push(error); }
      try { materials.dispose(); } catch (error) { failures.push(error); }
      if (failures.length !== 0)
        throw new AggregateError(failures, "Scalp resource disposal failed.");
    },
  };
}

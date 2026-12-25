import type {
  IAutoMovieHumanPreparedSkin,
  IAutoMovieHumanScalpHair,
  IAutoMovieMesh,
} from "@automovie/interface";
import { AutoMovieGeometryCanonicalJson } from "@automovie/geometry";
import { AutoMovieRenderStrands, type IAutoMovieRenderStrandsObject } from "@automovie/render";
import * as THREE from "three";

import type { IHumanHairBlend } from "../../../internal/hair-material/IHumanHairBlend";
import { blendHumanHair } from "../../../internal/hair-material/blendHumanHair";
import { drawHumanHairStroke } from "../../../internal/scalp-hair/drawHumanHairStroke";
import {
  prepareHumanHairSurface,
  prepareHumanHeadHair,
  readHumanHairDetail,
  widenHumanHair,
  type IHumanHairAtlas,
  type IHumanHairCover,
  type IHumanHairDetail,
  type IHumanHairPreparedSurface,
  type IHumanHairlineSkin,
  type IHumanScalpHair,
} from "../../../internal/scalp-hair";
import type { IHumanHairMaterials } from "../hair-material/IHumanHairMaterials";
import type { IHumanHairSurface } from "../hair-material/IHumanHairSurface";
import { prepareHumanHairMaterials } from "../hair-material/prepareHumanHairMaterials";
import type { IHumanHairCut } from "./IHumanHairCut";
import type { IHumanHairDraw } from "./IHumanHairDraw";
import type { IHumanHairLayer } from "./IHumanHairLayer";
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
 * shared across even colours. Hairs that differ in colour have a buffer of their own.
 *
 * @param skin Immutable prepared rest body in figure metres.
 * @param head Rendered head joint that carries the hair.
 * @param registration Figure metres into the head joint's rest frame.
 */
export function prepareHumanHairMount(
  skin: IHumanHairlineSkin & Pick<IAutoMovieHumanPreparedSkin, "restBones" | "revision">,
  head: THREE.Object3D,
  registration: THREE.Matrix4,
): IHumanHairMount {
  const local: THREE.Matrix4 = registration.clone();
  const materials: IHumanHairMaterials = prepareHumanHairMaterials();
  let shown: IHumanHairCut | null = null;
  let staged: IHumanHairCut | null = null;
  let surface: IHumanHairPreparedSurface | null = null;
  let mesh: THREE.Mesh | undefined;
  let strands: IAutoMovieRenderStrandsObject | undefined;
  let worn: { readonly mesh: THREE.Mesh; readonly surface: IHumanHairSurface }[] = [];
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
    if (cut === null) return;
    const failures: unknown[] = [];
    try { cut.geometry.dispose(); } catch (error) { failures.push(error); }
    for (const { geometry } of cut.layers) {
      try { geometry.dispose(); } catch (error) { failures.push(error); }
    }
    if (failures.length !== 0)
      throw new AggregateError(failures, "Scalp geometry disposal failed.");
  }

  /** Take off the locks of the shown cut and release their surfaces. */
  function undress(): void {
    const old: typeof worn = worn;
    worn = [];
    const failures: unknown[] = [];
    for (const { mesh: layer } of old) {
      try { layer.removeFromParent(); } catch (error) { failures.push(error); }
    }
    for (const { surface } of old) {
      try { surface.dispose(); } catch (error) { failures.push(error); }
    }
    if (failures.length !== 0)
      throw new AggregateError(failures, "Scalp layer disposal failed.");
  }

  /** Bring what draws the locks of a cut into buffers. */
  function layer({ core, cards, strokes }: IHumanHairCover): { readonly layers: readonly IHumanHairLayer[]; readonly bytes: number } {
    const layers: IHumanHairLayer[] = [];
    let bytes: number = 0;
    const pictures: readonly (readonly ["cards" | "core" | "strokes", IAutoMovieMesh, Pick<IHumanHairAtlas, "flow" | "shade" | "size">])[] = [
      ...(core === null ? [] : [["core", core.mesh, core.atlas] as const]),
      ...(cards === null ? [] : [["cards", cards.mesh, cards.atlas] as const]),
      ...(strokes === null ? [] : [["strokes", strokes, drawHumanHairStroke()] as const]),
    ];
    pictures.forEach(([kind, surface, atlas], i: number): void => {
      layers.push({
        name: `scalp.${kind}`, order: i, geometry: upload(surface),
        dress: (color): IHumanHairSurface => materials.cards(`hair.${kind}`, color, atlas),
      });
      bytes += atlas.shade.byteLength + atlas.flow.byteLength;
    });
    return { layers, bytes: layers.reduce((sum: number, { geometry }: IHumanHairLayer): number => sum + weigh(geometry), bytes) };
  }

  /** Draw the shown buffer at the current distance. A cut with locks keeps all of its hairs. */
  function refine(): void {
    if (mesh === undefined || shown === null || shown.layers.length > 0) return;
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
      seed?: number,
    ): IHumanHairDraw | null {
      if (disposed) throw new Error("The scalp mount has been disposed.");
      if (hair === undefined || hair.length === 0) return null;
      const blend: IHumanHairBlend | null = blendHumanHair(hair.color);
      // The hairs carry the colours that differ among them, and the material the lightest.
      const key: string = AutoMovieGeometryCanonicalJson.canonicalize({ ...hair, color: blend, seed: seed ?? null });
      let cut: IHumanHairCut | undefined =
        shown?.key === key ? shown : staged?.key === key ? staged : undefined;
      if (cut === undefined) {
        if (surface === null) surface = prepareHumanHairSurface(skin);
        const crop: IHumanScalpHair = prepareHumanHeadHair(skin, hair, seed, surface)!;
        const cover: IHumanHairCover = crop.create(blend);
        const geometry: THREE.BufferGeometry = upload(cover.ribbons);
        geometry.setAttribute(
          AutoMovieRenderStrands.OFFSET, new THREE.BufferAttribute(widenHumanHair(cover.ribbons.positions), 3),
        );
        const { layers, bytes }: ReturnType<typeof layer> = layer(cover);
        ++cuts;
        release(staged);
        cut = { key, crop, geometry, layers, bytes: weigh(geometry) + bytes };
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
        for (const { mesh: part } of worn) part.removeFromParent();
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
      undress();
      for (const { name, order, geometry, dress } of cut.layers) {
        const surface: IHumanHairSurface = dress(draw.color);
        const part: THREE.Mesh = new THREE.Mesh(geometry, surface.material);
        worn.push({ mesh: part, surface });
        part.name = name;
        part.renderOrder = order;
        part.matrixAutoUpdate = false;
        part.matrix.copy(local);
        part.castShadow = false;
        part.receiveShadow = true;
        head.add(part);
        part.updateMatrixWorld(true);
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
      const failures: unknown[] = [];
      try {
        try { mesh?.removeFromParent(); } catch (error) { failures.push(error); }
        try { strands?.dispose(); } catch (error) { failures.push(error); }
        mesh = undefined;
        try { undress(); } catch (error) { failures.push(error); }
        for (const cut of [shown, staged]) {
          try { release(cut); } catch (error) { failures.push(error); }
        }
        try { materials.dispose(); } catch (error) { failures.push(error); }
      } finally {
        shown = null;
        staged = null;
        surface = null;
      }
      if (failures.length !== 0)
        throw new AggregateError(failures, "Scalp resource disposal failed.");
    },
  };
}

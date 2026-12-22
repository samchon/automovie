import type { IAutoMovieMaterial } from "@automovie/interface";
import {
  AutoMovieRenderMaterial,
  type IAutoMovieRenderModelInstance,
} from "@automovie/render";
import * as THREE from "three";

import type { IHumanBrowDraw } from "../../../internal/brow-appearance/IHumanBrowDraw";
import type { IHumanBrowSet } from "../../../internal/brow-appearance/IHumanBrowSet";
import { bakeHumanBrowHair } from "../../../internal/hair-material/bakeHumanBrowHair";
import { humanBrowMaterial } from "../../../internal/hair-material/humanBrowMaterial";
import type { IHumanDrawnSkin } from "../IHumanDrawnSkin";
import { uploadHumanHairImage } from "../hair-material/uploadHumanHairImage";
import type { IHumanBrowMount } from "./IHumanBrowMount";

/**
 * Draw brows on one live instance and pose them on its drawn skin.
 *
 * Each side is one mesh in the model root, which draws the body's own frame. A
 * colour or density edit paints a new image and keeps the strips.
 *
 * @param instance Live instance that draws the skin.
 * @param drawn Reader of that instance's body.
 * @param turn Reader of the head's rotation from rest in the body's frame.
 */
export function prepareHumanBrowMount(
  instance: IAutoMovieRenderModelInstance,
  drawn: IHumanDrawnSkin,
  turn: () => THREE.Quaternion,
): IHumanBrowMount {
  let shown: IDrawnBrow[] = [];
  let images: number = 0;
  let disposed: boolean = false;

  function surface(set: IHumanBrowSet, seed: number): IBrowSurface {
    const { side, color, density }: IHumanBrowSet = set;
    const material: IAutoMovieMaterial = humanBrowMaterial(side, color, density, seed);
    const textureRef: IAutoMovieMaterial["baseColorTexture"] = material.baseColorTexture;
    const key: string =
      textureRef === null || textureRef === undefined
        ? ""
        : typeof textureRef === "string"
          ? textureRef
          : textureRef.asset;
    const prior: IDrawnBrow | undefined = shown.find(
      (entry: IDrawnBrow): boolean => entry.surface.key === key,
    );
    if (prior !== undefined) return prior.surface;
    const texture: THREE.DataTexture = uploadHumanHairImage(
      bakeHumanBrowHair(side, color, density, seed),
    );
    ++images;
    return {
      key,
      texture,
      material: AutoMovieRenderMaterial.build(material, (): THREE.DataTexture => texture),
    };
  }

  function build(set: IHumanBrowSet, seed: number): IDrawnBrow {
    const paint: IBrowSurface = surface(set, seed);
    const prior: IDrawnBrow | undefined = shown.find(
      (entry: IDrawnBrow): boolean => entry.set.sample === set.sample,
    );
    if (prior !== undefined) return { ...prior, set, surface: paint };
    const draw: IHumanBrowDraw = {
      positions: new Float32Array(3 * set.count),
      normals: new Float32Array(3 * set.count),
    };
    const geometry: THREE.BufferGeometry = new THREE.BufferGeometry();
    geometry.setAttribute(
      "position", new THREE.BufferAttribute(draw.positions, 3).setUsage(THREE.DynamicDrawUsage),
    );
    geometry.setAttribute(
      "normal", new THREE.BufferAttribute(draw.normals, 3).setUsage(THREE.DynamicDrawUsage),
    );
    geometry.setAttribute("uv", new THREE.BufferAttribute(set.uvs, 2));
    geometry.setIndex(new THREE.BufferAttribute(set.indices, 1));
    const object: IDrawnBrow["object"] = new THREE.Mesh(geometry, paint.material);
    object.name = `brows.${set.side}`;
    object.castShadow = !paint.material.transparent;
    object.receiveShadow = true;
    // Unposed buffers are empty until `update`, so draw nothing until then.
    object.visible = false;
    return { set, draw, object, surface: paint };
  }

  function show(next: IDrawnBrow[]): void {
    for (const { object, surface: paint } of shown) {
      if (!next.some((entry: IDrawnBrow): boolean => entry.object === object)) {
        object.removeFromParent();
        object.geometry.dispose();
      }
      if (!next.some((entry: IDrawnBrow): boolean => entry.surface === paint)) {
        paint.material.dispose();
        paint.texture.dispose();
      }
    }
    for (const { object, surface: paint } of next) {
      object.material = paint.material;
      if (object.parent === null) instance.model.object.add(object);
    }
    shown = next;
  }

  return {
    get images(): number { return images; },
    apply(sets: readonly IHumanBrowSet[], seed: number): void {
      if (disposed) throw new Error("The brow mount has been disposed.");
      show(sets.map((set: IHumanBrowSet): IDrawnBrow => build(set, seed)));
    },
    update(): void {
      if (disposed) throw new Error("The brow mount has been disposed.");
      if (shown.length === 0) return;
      drawn.check();
      const rotation: THREE.Quaternion = turn();
      for (const { set, draw, object } of shown) {
        drawn.read(set.vertices);
        set.sample(drawn.positions, draw, rotation);
        object.geometry.getAttribute("position").needsUpdate = true;
        object.geometry.getAttribute("normal").needsUpdate = true;
        object.geometry.computeBoundingSphere();
        object.visible = true;
      }
    },
    dispose(): void {
      if (disposed) return;
      disposed = true;
      show([]);
    },
  };
}

/** One brow image and the material that shows it. */
interface IBrowSurface {
  /** Everything that changes the image. */
  readonly key: string;
  readonly texture: THREE.DataTexture;
  readonly material: THREE.MeshPhysicalMaterial;
}

/** One side's draw state. */
interface IDrawnBrow {
  readonly set: IHumanBrowSet;

  /** Buffers the object draws. */
  readonly draw: IHumanBrowDraw;
  readonly object: THREE.Mesh<THREE.BufferGeometry, THREE.MeshPhysicalMaterial>;
  readonly surface: IBrowSurface;
}

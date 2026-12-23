import type { IAutoMovieRenderModelInstance } from "@automovie/render";
import * as THREE from "three";

import type { IHumanBrowDraw } from "../../../internal/brow-appearance/IHumanBrowDraw";
import type { IHumanBrowSet } from "../../../internal/brow-appearance/IHumanBrowSet";
import { shadeHumanBrowHairs } from "../../../internal/brow-appearance/shadeHumanBrowHairs";
import { humanBrowMaterial } from "../../../internal/hair-material/humanBrowMaterial";
import type { IHumanDrawnSkin } from "../IHumanDrawnSkin";
import { buildHumanHairPictureMaterial } from "../hair-material/buildHumanHairPictureMaterial";
import type { IHumanBrowMount } from "./IHumanBrowMount";

/**
 * Draw brows on one live instance and pose them on its drawn skin.
 *
 * Each side is one mesh of cards in the model root, which draws the body's own
 * frame. A colour edit draws the hairs anew and keeps the cards.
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
  let disposed: boolean = false;

  function build(set: IHumanBrowSet, seed: number): IDrawnBrow {
    const prior: IDrawnBrow | undefined = shown.find(
      (entry: IDrawnBrow): boolean => entry.set.sample === set.sample,
    );
    const { cards, shades }: IHumanBrowSet = set;
    const material: THREE.MeshPhysicalMaterial = prior?.set.color === set.color && prior.seed === seed
      ? prior.material
      : buildHumanHairPictureMaterial(
          humanBrowMaterial(set.side, set.color),
          cards.draw(shadeHumanBrowHairs({ count: shades.length, shades }, set.color, seed)),
        );
    if (prior !== undefined) return { ...prior, set, seed, material };
    const draw: IHumanBrowDraw = {
      positions: new Float32Array(3 * cards.count),
      normals: new Float32Array(3 * cards.count),
    };
    const geometry: THREE.BufferGeometry = new THREE.BufferGeometry();
    geometry.setAttribute(
      "position", new THREE.BufferAttribute(draw.positions, 3).setUsage(THREE.DynamicDrawUsage),
    );
    geometry.setAttribute(
      "normal", new THREE.BufferAttribute(draw.normals, 3).setUsage(THREE.DynamicDrawUsage),
    );
    geometry.setAttribute("uv", new THREE.BufferAttribute(cards.uvs, 2));
    geometry.setIndex(new THREE.BufferAttribute(cards.indices, 1));
    const object: IDrawnBrow["object"] = new THREE.Mesh(geometry, material);
    object.name = `brows.${set.side}`;
    // As in Humanoit's `createBrows`, the hairs only receive shadows.
    object.receiveShadow = true;
    // Unposed buffers are empty until `update`, so draw nothing until then.
    object.visible = false;
    return { set, seed, draw, object, material };
  }

  function show(next: IDrawnBrow[]): void {
    for (const { object, material } of shown) {
      if (!next.some((entry: IDrawnBrow): boolean => entry.object === object)) {
        object.removeFromParent();
        object.geometry.dispose();
      }
      if (!next.some((entry: IDrawnBrow): boolean => entry.material === material))
        material.dispose();
    }
    for (const { object, material } of next) {
      object.material = material;
      if (object.parent === null) instance.model.object.add(object);
    }
    shown = next;
  }

  return {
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
        drawn.read(set.cards.vertices);
        set.cards.sample(drawn.positions, draw, rotation);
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

/** One side's draw state. */
interface IDrawnBrow {
  readonly set: IHumanBrowSet;
  readonly seed: number;

  /** Buffers the object draws. */
  readonly draw: IHumanBrowDraw;
  readonly object: THREE.Mesh<THREE.BufferGeometry, THREE.MeshPhysicalMaterial>;

  readonly material: THREE.MeshPhysicalMaterial;
}

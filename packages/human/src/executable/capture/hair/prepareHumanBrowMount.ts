import {
  AutoMovieRenderMaterial,
  type IAutoMovieRenderModelInstance,
} from "@automovie/render";
import * as THREE from "three";

import type { IHumanBrowDraw } from "../../../internal/brow-appearance/IHumanBrowDraw";
import type { IHumanBrowSet } from "../../../internal/brow-appearance/IHumanBrowSet";
import { shadeHumanBrowHairs } from "../../../internal/brow-appearance/shadeHumanBrowHairs";
import { humanBrowMaterial } from "../../../internal/hair-material/humanBrowMaterial";
import type { IHumanDrawnSkin } from "../IHumanDrawnSkin";
import type { IHumanBrowMount } from "./IHumanBrowMount";

/**
 * Draw brows on one live instance and pose them on its drawn skin.
 *
 * Each side is one mesh in the model root, which draws the body's own frame. A
 * colour edit dyes the hairs and keeps their shape.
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
    const colors: THREE.BufferAttribute = new THREE.BufferAttribute(
      Float32Array.from(shadeHumanBrowHairs(set, set.color, seed)), 3,
    );
    const material: THREE.MeshPhysicalMaterial = prior?.set.color === set.color
      ? prior.material
      : AutoMovieRenderMaterial.build(humanBrowMaterial(set.side, set.color));
    material.vertexColors = true;
    if (prior !== undefined) return { ...prior, set, colors, material };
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
    const object: IDrawnBrow["object"] = new THREE.Mesh(geometry, material);
    object.name = `brows.${set.side}`;
    // As in Humanoit's `createBrows`, the hairs only receive shadows.
    object.receiveShadow = true;
    // Unposed buffers are empty until `update`, so draw nothing until then.
    object.visible = false;
    return { set, draw, object, colors, material };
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
    for (const { object, colors, material } of next) {
      object.geometry.setAttribute("color", colors);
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

/** One side's draw state. */
interface IDrawnBrow {
  readonly set: IHumanBrowSet;

  /** Buffers the object draws. */
  readonly draw: IHumanBrowDraw;
  readonly object: THREE.Mesh<THREE.BufferGeometry, THREE.MeshPhysicalMaterial>;

  /** Shade and dye of every vertex. */
  readonly colors: THREE.BufferAttribute;
  readonly material: THREE.MeshPhysicalMaterial;
}

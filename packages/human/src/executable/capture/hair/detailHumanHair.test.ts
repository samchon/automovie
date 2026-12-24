import type { IAutoMovieMesh } from "@automovie/interface";
import assert from "node:assert/strict";
import * as THREE from "three";
import { test } from "vitest";

import { emitHumanHairRibbons } from "../../../internal/scalp-hair/emitHumanHairRibbons";
import { detailHumanHair } from "./detailHumanHair";

test("a width of one gives every ribbon its own width again about its hair", (): void => {
  const way: number[] = [0, 0.1, 0, 0.01, 0.11, 0, 0.02, 0.11, 0.004, 0, 0.1, 0.02, 0, 0.11, 0.03, 0, 0.1, 0.04];
  const mesh: IAutoMovieMesh = emitHumanHairRibbons(
    {
      count: 2, points: 3, positions: Float64Array.from(way), keys: Uint32Array.of(1, 2),
      radii: new Float32Array(6).fill(0.00015), tones: Float32Array.of(1, 1),
    },
    { tilts: new Float32Array(18) },
    [0, 0, 0], new Float32Array(18).fill(1), [0, 1],
  );
  const geometry: THREE.BufferGeometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(mesh.positions, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(mesh.uvs!, 2));
  geometry.setIndex(Array.from(mesh.indices!));
  const index: number[] = Array.from(geometry.index!.array);
  detailHumanHair(geometry);
  assert.equal(geometry.morphTargetsRelative, true);
  const delta: ArrayLike<number> = geometry.morphAttributes.position![0]!.array;
  for (let corner: number = 0; corner < 12; ++corner)
    for (let axis: number = 0; axis < 3; ++axis)
      // Float32 metres near a tenth round below ten nanometres.
      assert.ok(Math.abs(
        delta[3 * corner + axis]! - (mesh.positions[3 * corner + axis]! - way[3 * Math.floor(corner / 2) + axis]!),
      ) < 1e-8);
  assert.deepEqual(Array.from(geometry.index!.array), index);
  geometry.dispose();
});

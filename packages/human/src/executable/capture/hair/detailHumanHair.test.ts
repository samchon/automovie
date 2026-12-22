import type { IAutoMovieMesh } from "@automovie/interface";
import assert from "node:assert/strict";
import * as THREE from "three";
import { test } from "vitest";

import { emitHumanHairCards } from "../../../internal/scalp-hair/emitHumanHairCards";
import { detailHumanHair } from "./detailHumanHair";

/** A straight guide of some 10 mm steps beside the others. */
function straight(steps: number, side: number): number[] {
  return Array.from({ length: steps + 1 }, (_: unknown, k: number): number[] => [side, -0.01 * k, 0]).flat();
}

test("a folded guide and cards of different lengths leave every card's triangles together", (): void => {
  // The last step runs back along the one before it, so this guide has no card.
  const folded: number[] = [0, 0, 0, 0, -0.01, 0, 0, -0.02, 0, 0.004, -0.011, 0];
  const guides: number[][] = [straight(5, 0.1), folded, straight(2, 0.2), straight(1, 0.3), straight(3, 0.4)];
  const starts: number[] = [0];
  for (const guide of guides) starts.push(starts.at(-1)! + guide.length / 3);
  const mesh: IAutoMovieMesh = emitHumanHairCards({
    points: Float64Array.from(guides.flat()),
    starts: Uint32Array.from(starts),
    normals: Float64Array.from(guides.flatMap((): number[] => [0, 0, 1])),
  }, 0.01);
  const geometry: THREE.BufferGeometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(mesh.positions, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(mesh.uvs!, 2));
  geometry.setIndex(mesh.indices!);
  const ends: Uint32Array = detailHumanHair(geometry);
  assert.equal(ends.length, 4);
  const index: number[] = Array.from(geometry.index!.array);
  const drawn: [number, number][] = Array.from(ends, (end: number, card: number): [number, number] => {
    const corners: number[] = index.slice(card === 0 ? 0 : ends[card - 1]!, end);
    const sides: Set<number> = new Set(corners.map((corner: number): number =>
      Math.round(10 * mesh.positions[3 * corner]!)));
    assert.equal(sides.size, 1);
    return [[...sides][0]!, corners.length / 6];
  });
  assert.deepEqual(drawn.sort((a: [number, number], b: [number, number]): number => a[0] - b[0]),
    [[1, 5], [2, 2], [3, 1], [4, 3]]);
  geometry.dispose();
});

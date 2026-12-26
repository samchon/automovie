import { nclose } from "@automovie/config";
import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanSkinContour } from "../../garment-wearer/IHumanSkinContour";
import { prepareHumanSkinContours } from "../../garment-wearer/prepareHumanSkinContours";
import { readHumanHipTape } from "./readHumanHipTape";

test("the hip tape reaches both unequal thighs past the trunk and excludes a wrist", (): void => {
  const positions: number[] = [];
  const indices: number[] = [];
  const coordinates: number[] = [];
  const owners: string[] = [];
  function part(owner: string, low: number, high: number): void {
    const base: number = positions.length / 3;
    const id: number = owners.push(owner) - 1;
    for (const y of [0, 2]) {
      positions.push(low, y, -1, high, y, -1, high, y, 1, low, y, 1);
      for (let i: number = 0; i < 4; ++i) coordinates.push(id, 0, 0);
    }
    for (let i: number = 0; i < 4; ++i) {
      const a: number = base + i;
      const b: number = base + (i + 1) % 4;
      indices.push(a, b, b + 4, a, b + 4, a + 4);
    }
  }
  part("trunk", -2, 2);
  part("arm.left", 7, 8);
  part("leg.right", -4, -1);
  part("leg.left", 1, 3);
  const center: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
  const cut: IHumanSkinContour[] = prepareHumanSkinContours({ positions, indices })(center, { x: 0, y: 1, z: 0 });
  for (const contours of [cut, [...cut].reverse()]) {
    const tape: ReturnType<typeof readHumanHipTape> = readHumanHipTape(contours, center, { indices, coordinates, owners });
    // A rectangle from -4 to 3, two millimetres deep.
    assert.ok(nclose(tape.girth, 18, 1e-12));
    assert.equal(tape.parts.length, 3);
    assert.equal(new Set(tape.parts).size, 3);
  }
});

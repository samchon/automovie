import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  AutoMovieHumanoidBone,
  AutoMovieHumanoidRegion,
  IAutoMovieResolvedBone,
  IAutoMovieSubjectBox,
} from "@automovie/interface";

import type { IAutoMovieHumanSurfaces } from "../../typings/IAutoMovieHumanSurfaces";
import { CONTACT } from "./CONTACT";
import { humanoidSurfaceExtents } from "./humanoidSurfaceExtents";

const IDENTITY = { x: 0, y: 0, z: 0, w: 1 };
// The bone stands at (0, 1, 0), unturned.
const at = (bone: AutoMovieHumanoidBone): IAutoMovieResolvedBone => ({
  bone,
  localRotation: IDENTITY,
  worldPosition: { x: 0, y: 1, z: 0 },
  worldRotation: IDENTITY,
});
// Every bone's box is 1 deep at its thinnest.
const bounds: (bone: string) => IAutoMovieSubjectBox = () => ({ min: { x: 0, y: 0, z: 0 }, max: { x: 2, y: 1, z: 3 } });

function frame(x: number, nz: number): IAutoMovieHumanSurfaces.IFrame {
  return { bone: "chest", point: { x, y: 0, z: 0 }, normal: { x: 0, y: 0, z: nz } };
}

function regions(entries: Partial<Record<AutoMovieHumanoidRegion, IAutoMovieHumanSurfaces.IFrame>>): Record<AutoMovieHumanoidRegion, IAutoMovieHumanSurfaces.IFrame> {
  return entries as Record<AutoMovieHumanoidRegion, IAutoMovieHumanSurfaces.IFrame>;
}

describe("humanoidSurfaceExtents", () => {
  test("halves the gap to the nearest region facing the same way", () => {
    const out = humanoidSurfaceExtents(regions({ chestLeft: frame(0, 1), chestRight: frame(0.2, 1), upperBack: frame(0.05, -1) }), at, bounds);
    assert.ok(Math.abs(out.chestLeft - 0.1) <= 1e-12);
    assert.ok(Math.abs(out.chestRight - 0.1) <= 1e-12);
  });

  test("caps a lone region at half its bone's thinnest breadth", () => {
    const out = humanoidSurfaceExtents(regions({ chestLeft: frame(0, 1), upperBack: frame(0.05, -1) }), at, bounds);
    assert.equal(out.chestLeft, 0.5);
    assert.equal(out.upperBack, 0.5);
  });

  test("keeps at least the contact radius", () => {
    const out = humanoidSurfaceExtents(regions({ chestLeft: frame(0, 1), chestRight: frame(0.001, 1) }), at, bounds);
    assert.equal(out.chestLeft, CONTACT);
  });
});

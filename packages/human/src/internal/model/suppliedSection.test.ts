import assert from "node:assert/strict";

import type { IAutoMovieDressingSurface } from "@automovie/interface";
import { test } from "vitest";

import { suppliedSection } from "./suppliedSection";
import { suppliedWearer } from "./suppliedWearer";

const surface: IAutoMovieDressingSurface = {
  type: "surface",
  positions: [-1, 0, -1, 2, 0, -1, 2, 0, 1, -1, 0, 1, -1, 1, -1, 2, 1, -1, 2, 1, 1, -1, 1, 1],
  indices: [0, 4, 1, 1, 4, 5, 1, 5, 2, 2, 5, 6, 2, 6, 3, 3, 6, 7, 3, 7, 0, 0, 7, 4],
  joints: {},
};

test("a supplied plane splits the actual surface and respects explicit exclusions", (): void => {
  const wearer: ReturnType<typeof suppliedWearer> = suppliedWearer(surface);
  assert.ok(wearer.success);
  const section: ReturnType<typeof suppliedSection> = suppliedSection(
    wearer.value, undefined, "waist", { x: 0, y: 0.5, z: 0 },
  );
  assert.ok(section.success);
  assert.equal(section.value.frontLeft, 3);
  assert.equal(section.value.backRight, 2);
  assert.equal(suppliedSection(wearer.value, [], "waist", section.value.center).success, false);
});

test("a damaged mesh and out-of-range region both report their own source", (): void => {
  const result: ReturnType<typeof suppliedWearer> = suppliedWearer({
    ...surface, indices: [0, 1, 8], vertices: [-1],
  });
  assert.ok(!result.success);
  assert.deepEqual(result.errors[0]!.segments, ["wearer", "indices", 2]);
  assert.deepEqual(result.errors[1]!.segments, ["wearer", "vertices", 0]);
});

test("a supplied surface preserves declared joint pairs, frames and rings, and reports invalid entries", (): void => {
  const rings = {
    trunk: {
      points: [{ x: 0, y: 0, z: 1 }, { x: 1, y: 0, z: 0 }, { x: -1, y: 0, z: 0 }],
      line: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }],
      front: { x: 0, y: 0, z: 1 },
    },
  };
  const pairs = [["leftHip", "rightHip"]] as const;
  const frames = {
    hips: { position: { x: 0, y: 0.9, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  };
  const orientation = {
    hips: { x: 0, y: 0, z: 0, w: 1 },
  };
  const ok = suppliedWearer({ ...surface, pairs, frames, orientation, rings });
  assert.ok(ok.success);
  assert.deepEqual(ok.value.pairs, pairs);
  assert.deepEqual(ok.value.frames, frames);
  assert.deepEqual(ok.value.orientation, orientation);
  assert.deepEqual(ok.value.rings, rings);
  const bad = suppliedWearer({
    ...surface,
    pairs: [["", "rightHip"], ["hips", "hips"]],
    frames: {
      badPos: { position: { x: Number.MAX_VALUE, y: Number.MAX_VALUE, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      badRot: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 2 } },
    },
    orientation: {
      badOri: { x: 0, y: 0, z: 0, w: 0 },
    },
    rings: {
      " ": {
        points: [{ x: 0, y: 0, z: 1 }, { x: 1, y: 0, z: 0 }, { x: -1, y: 0, z: 0 }],
        line: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }],
        front: { x: 0, y: 0, z: 1 },
      },
      short: { points: [{ x: 0, y: 0, z: 0 }], line: [{ x: 0, y: 0, z: 0 }], front: { x: 0, y: 0, z: 1 } },
      zeroFront: {
        points: [{ x: 0, y: 0, z: 1 }, { x: 1, y: 0, z: 0 }, { x: -1, y: 0, z: 0 }],
        line: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }],
        front: { x: 0, y: 0, z: 0 },
      },
    },
  });
  assert.ok(!bad.success);
  assert.deepEqual(
    bad.errors.map(({ segments }) => segments),
    [
      ["wearer", "pairs", 0],
      ["wearer", "pairs", 1],
      ["wearer", "frames", "badPos"],
      ["wearer", "frames", "badRot"],
      ["wearer", "orientation", "badOri"],
      ["wearer", "rings", " "],
      ["wearer", "rings", "short"],
      ["wearer", "rings", "zeroFront"],
    ],
  );
  const sparse = suppliedWearer({
    ...surface,
    rings: { trunk: rings.trunk, omitted: undefined as unknown as (typeof rings)["trunk"] },
  });
  assert.ok(sparse.success);
});

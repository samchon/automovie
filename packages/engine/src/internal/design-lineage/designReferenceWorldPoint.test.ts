import type { IAutoMovieDesignSourceFrame } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { designReferenceWorldPoint } from "./designReferenceWorldPoint";

const FRAME = {
  id: "plan", anchor: { x: 10, y: 20 }, scale: "s", scaleCandidates: [{ id: "s", metersPerUnit: 0.5 }],
  axisX: { x: 2, y: 0, z: 0 }, axisY: { x: 0, y: 0, z: -1 }, origin: { x: 1, y: 0, z: 1 }, transform: null,
} as unknown as IAutoMovieDesignSourceFrame;

void test("maps a source point through the anchor, the scale and the unit axes", (): void => {
  // (14 - 10) * 0.5 = 2 along +x, (24 - 20) * 0.5 = 2 along -z.
  assert.deepEqual(designReferenceWorldPoint(FRAME, { x: 14, y: 24 }), { x: 3, y: 0, z: -1 });
});

void test("applies the frame transform as scale, then rotation, then translation", (): void => {
  const turned = { ...FRAME, transform: {
    translation: { x: 0, y: 5, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 2 }, scale: { x: 2, y: 1, z: 1 },
  } } as unknown as IAutoMovieDesignSourceFrame;
  // The unnormalized identity quaternion is normalized first.
  assert.deepEqual(designReferenceWorldPoint(turned, { x: 14, y: 24 }), { x: 6, y: 5, z: -1 });
});

void test("refuses a frame with no settled scale", (): void => {
  assert.throws(() => designReferenceWorldPoint({ ...FRAME, scale: null } as IAutoMovieDesignSourceFrame, { x: 1, y: 2 }), /design frame "plan" has no settled scale, so source point \(1, 2\)/);
});

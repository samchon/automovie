import { nclose } from "@automovie/config";
import type { IAutoMovieSurface } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { preparePoint } from "../rigid-transforms/rigidTransform/preparePoint";
import { prepareAxisAngle } from "../rotation/quaternion";
import { environmentPatch } from "./environmentPatch";

const deck: IAutoMovieSurface = {
  id: "deck", kind: "deck", height: { kind: "plane", originHeight: 0.5, slopeX: 0.1, slopeZ: 0 },
  polygon: [[-2, -1], [2, -1], [2, 1], [-2, 1]].map(([x, z]) => ({ x: x!, y: 0, z: z! })),
};

test("a deck that heels bears where its corners are", (): void => {
  const frame = { position: { x: 3, y: 2, z: -1 }, rotation: prepareAxisAngle({ x: 0.6, y: 0, z: 0.8 })(20) };
  const { rule, support } = environmentPatch("ship", "ship", deck, frame, true);
  const world = preparePoint(frame);
  assert.ok(rule.kind === "plane");
  for (const [i, p] of deck.polygon.entries()) {
    const corner = world({ x: p.x, y: 0.5 + 0.1 * p.x, z: p.z });
    const laid = support.boundary[i]!;
    for (const axis of ["x", "y", "z"] as const)
      assert.ok(nclose(laid[axis], corner[axis], 1e-12), `${i} ${axis}`);
    assert.ok(nclose(rule.originHeight + rule.slopeX * corner.x + rule.slopeZ * corner.z, corner.y, 1e-12));
  }
});

test("preserves the plane height when opposing slopes cancel at a translated or tilted deck", (): void => {
  const slope: number = 9007199254740992;
  const position = { x: 1, y: 1, z: 1 };
  const translated = environmentPatch("ship", "ship", {
    ...deck, height: { kind: "plane", originHeight: 0, slopeX: -slope, slopeZ: slope },
  }, { position, rotation: { x: 0, y: 0, z: 0, w: 1 } }, true);
  assert.ok(translated.rule.kind === "plane");
  assert.equal(translated.rule.originHeight, 1);
  // A third of a turn about (1, 1, 1) sends local (x, y, z) to (z, x, y).
  const tilted = environmentPatch("ship", "ship", {
    ...deck, polygon: [position, { x: 0, y: 0, z: 1 }, { x: 0, y: 0, z: 0 }],
    height: { kind: "plane", originHeight: 1, slopeX: -2 * slope, slopeZ: 2 * slope },
  }, { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0.5, y: 0.5, z: 0.5, w: 0.5 } }, true);
  assert.deepEqual(tilted.support.boundary[0], position);
});

test("a deck that has turned over bears nothing", (): void => {
  const frame = { position: { x: 0, y: 0, z: 0 }, rotation: prepareAxisAngle({ x: 1, y: 0, z: 0 })(120) };
  assert.throws(() => environmentPatch("ship", "ship", deck, frame, true), /bears nothing/);
});

import { nclose } from "@automovie/config";
import { AutoMovieGeometryQuaternion as Q } from "@automovie/geometry";
import type { IAutoMoviePhysicalShape, IAutoMovieQuaternion } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { overlappingParts } from "./overlappingParts";

const ball = (id: string, radius: number, y: number = 0): IAutoMoviePhysicalShape => ({
  id, kind: "sphere", material: "body", radius, transform: { position: { x: 0, y, z: 0 }, rotation: Q.identity() },
});
const part = (
  bone: string, parent: string | null, [x, y, z]: readonly [number, number, number], ...shapes: IAutoMoviePhysicalShape[]
): overlappingParts.IPart => ({ bone, parent, origin: { x, y, z }, shapes });
const names = (parts: readonly overlappingParts.IPart[], turns: readonly IAutoMovieQuaternion[] = []): readonly string[] =>
  overlappingParts(parts, () => turns).map(({ a, b }) => `${a}/${b}`);

test("the legs of a broad four-legged body lie in each other, and those of a slim one do not", (): void => {
  const body = (radius: number): readonly overlappingParts.IPart[] => [
    part("trunk", null, [0, 1, 0], ball("trunk", 0.3)),
    ...[["frontLeft", 0.15, 0.6], ["frontRight", -0.15, 0.6], ["backLeft", 0.15, -0.6], ["backRight", -0.15, -0.6]].map(
      ([leg, x, z]) => part(leg as string, "trunk", [x as number, 0.6, z as number], ball(leg as string, radius)),
    ),
  ];
  assert.deepEqual(names(body(0.1)), []);
  const [front, back, ...others] = overlappingParts(body(0.2), () => []);
  assert.deepEqual(others, []);
  for (const [pair, name] of [[front!, "front"], [back!, "back"]] as const) {
    assert.deepEqual([pair.a, pair.b, pair.joints, pair.share], [`${name}Left`, `${name}Right`, 2, null]);
    // Two balls of 0.2 whose centres are 0.3 apart.
    assert.ok(nclose(pair.depth!, 0.1, 1e-6));
  }
});

test("parts beyond a short middle part count when most turns bring them together", (): void => {
  // The tool's ball stands 0.5 above its own joint, and the arm's lies 0.5 below that joint.
  const arm: readonly overlappingParts.IPart[] = [
    part("arm", null, [0, 0, 0], ball("arm", 0.08, -0.3)),
    part("wrist", "arm", [0, 0.1, 0], ball("wrist", 0.02)),
    part("tool", "wrist", [0, 0.2, 0], ball("tool", 0.1, 0.5)),
  ];
  const half: IAutoMovieQuaternion = Q.prepareAxisAngle({ x: 0, y: 0, z: 1 })(180);
  assert.deepEqual(names(arm), []);
  // Of the turns of both joints, only a half turn of the tool alone folds it onto the arm.
  assert.deepEqual(names(arm, [Q.identity(), half]), []);
  const folded: readonly overlappingParts.IOverlap[] = overlappingParts(arm, (bone) => [bone === "tool" ? half : Q.identity()]);
  assert.deepEqual(folded, [{ a: "arm", b: "tool", joints: 2, depth: null, share: 1 }]);
});

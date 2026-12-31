import { nclose } from "@automovie/config";
import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type { IAutoMoviePhysicalShape, IAutoMovieQuaternion } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { overlappingParts } from "./overlappingParts";

const ball = (id: string, radius: number, y: number = 0): IAutoMoviePhysicalShape => ({
  id, kind: "sphere", material: "body", radius, transform: { position: { x: 0, y, z: 0 }, rotation: AutoMovieGeometryQuaternion.identity() },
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
  const half: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 0, y: 0, z: 1 })(180);
  assert.deepEqual(names(arm), []);
  // Of the turns of both joints, only a half turn of the tool alone folds it onto the arm.
  assert.deepEqual(names(arm, [AutoMovieGeometryQuaternion.identity(), half]), []);
  const folded: readonly overlappingParts.IOverlap[] = overlappingParts(arm, (bone) => [bone === "tool" ? half : AutoMovieGeometryQuaternion.identity()]);
  assert.deepEqual(folded, [{ a: "arm", b: "tool", joints: 2, depth: null, share: 1 }]);
});

test("a body gives the same overlaps in every order of its parts", (): void => {
  const half: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 0, y: 0, z: 1 })(180);
  // The arms stand 0.3 apart and lie in each other. The tool reaches the root only when it is folded.
  const [root, left, right, wrist, tool] = [
    part("root", null, [0, 0, 0], ball("root", 0.05)),
    part("left", "root", [-0.15, 0.6, 0], ball("left", 0.2)),
    part("right", "root", [0.15, 0.6, 0], ball("right", 0.2)),
    part("wrist", "root", [0, -0.1, 0], ball("wrist", 0.02)),
    part("tool", "wrist", [0, -0.2, 0], ball("tool", 0.1, -0.2)),
  ] as const;
  for (const parts of [
    [root, left, right, wrist, tool], [left, right, root, tool, wrist], [tool, right, wrist, left, root],
  ]) {
    const found = overlappingParts(parts, (bone) => [bone === "tool" ? half : AutoMovieGeometryQuaternion.identity()])
      .map(({ a, b, joints, depth, share }) => ({ pair: [a, b].sort().join("/"), joints, depth, share }));
    assert.deepEqual(found.map(({ pair, joints, share }) => [pair, joints, share]), [
      ["left/right", 2, null], ["root/tool", 2, 1],
    ]);
    // Two balls of 0.2 whose centres are 0.3 apart.
    assert.ok(nclose(found[0]!.depth!, 0.1, 1e-6));
  }
});

test("parts that carry each other in a circle end the search and leave the overlaps of the others", (): void => {
  assert.deepEqual(names([
    part("one", "two", [0, 0, 0], ball("one", 0.3)),
    part("two", "one", [0, 0, 0], ball("two", 0.3)),
    part("root", null, [0, 0, 0], ball("root", 0.05)),
    part("left", "root", [-0.15, 0.6, 0], ball("left", 0.2)),
    part("right", "root", [0.15, 0.6, 0], ball("right", 0.2)),
  ]), ["left/right"]);
});

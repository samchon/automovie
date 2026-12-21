import assert from "node:assert/strict";
import { test } from "vitest";

import { editNativeSections } from "./editNativeSections";

test("head sections use signed heights from the bitragion and independent calipers", () => {
  const size = { breadth: 151, depth: 182 };
  const source = { wall: {
    headSkin: size, neckSkin: size, hipSkin: size,
    omphalionWall: size, underbustWall: size, bustWall: size,
  } };
  const head = [{ height: -35, breadth: 132, depth: 161 }, { height: 58, breadth: 144, depth: 172 }];
  const edited = editNativeSections(source, { head });
  assert.deepEqual(edited.head, head);
  assert.notEqual(edited.head![0], head[0]);
  assert.ok(!("head" in source));
  for (const bad of [[], [{}], [head[1], head[0]], [head[0], head[0]],
    [{ ...head[0], depth: 0 }], [{ ...head[1], height: Infinity }]])
    assert.throws(() => editNativeSections(edited, { head: bad }));
});

test("a caliper edit leaves the other axis, stations and source intact", () => {
  const size = { breadth: 43, depth: 30 };
  const arm = { upperArm: size, elbow: size, forearm: size, wrist: size };
  const source = { arm, lengths: { forearm: 240 } };
  const next = editNativeSections(source, { arm: { wrist: { depth: 32 } } });
  assert.deepEqual(next.arm.wrist, { breadth: 43, depth: 32 });
  assert.equal(next.arm.elbow, arm.elbow);
  assert.equal(next.lengths, source.lengths);
  assert.equal(arm.wrist.depth, 30);
  for (const patch of [
    {}, { arm: { wrist: { depth: 0 } } }, { arm: { wrist: { length: 12 } } },
    { arm: { knuckle: { breadth: 14 } } }, { leg: { knee: { depth: 64 } } },
    { lengths: { forearm: 255 } }, { arm: { wrist: { depth: Infinity } } },
  ]) assert.throws(() => editNativeSections(source, patch));
});

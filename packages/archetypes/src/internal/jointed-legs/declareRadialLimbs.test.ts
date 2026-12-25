import assert from "node:assert/strict";
import { test } from "vitest";

import { declareRadialLimbs } from "./declareRadialLimbs";

const declare = (count: number, links: number) =>
  declareRadialLimbs<"length", string>({
    count,
    links,
    part: (index) => `limb${index + 1}`,
    joint: (index) => `root${index + 1}`,
    radius: 0.01,
    root: { along: 0, out: 0.1 },
    tip: { along: { dimension: "length" }, out: 0.2 },
    limits: { flexion: { least: -10, most: 30 } },
    color: "#000000",
  });

test("chains each limb's links from its root to its tip", (): void => {
  for (const [count, links] of [
    [4, 3],
    [10, 1],
  ] as const) {
    const { parts, joints } = declare(count, links);
    assert.equal(parts.length, count * links);
    assert.equal(joints.length, count * links);
    joints.forEach((joint, place) => {
      const link = place % links;
      assert.deepEqual(joint.carries, [parts[place]!.id]);
      assert.equal(joint.rides, link === 0 ? null : joints[place - 1]!.id);
    });
  }
  const { parts, joints } = declare(4, 3);
  assert.deepEqual(
    parts.slice(3, 6).map(({ id }) => id),
    ["limb2", "limb2Link2", "limb2Link3"],
  );
  assert.deepEqual(
    joints.slice(3, 6).map(({ id }) => id),
    ["root2", "root2Link2", "root2Link3"],
  );
});

test("hangs each limb on the joint that is stated for its root", (): void => {
  const { joints } = declareRadialLimbs<never, string>({
    count: 2,
    links: 2,
    part: (index) => `limb${index + 1}`,
    joint: (index) => `root${index + 1}`,
    radius: 0.01,
    root: { along: 0, out: 0.1 },
    tip: { along: -1, out: 0.2 },
    rides: (index) => `rim${index + 1}`,
    limits: {},
    color: "#000000",
  });
  assert.deepEqual(joints.map(({ rides }) => rides), ["rim1", "root1", "rim2", "root2"]);
});

test("flexes each limb about the level square to its own direction", (): void => {
  const { joints } = declare(4, 1);
  joints.forEach((joint, index) => {
    assert.ok(joint.kind === "ball");
    const { x, y, z } = joint.lateral as { x: number; y: number; z: number };
    const angle = (index * Math.PI) / 2;
    // A turn about this axis takes the way back, -Z, to the limb's outside.
    assert.ok(Math.abs(-y - Math.cos(angle)) <= 1e-12);
    assert.ok(Math.abs(x - Math.sin(angle)) <= 1e-12);
    assert.equal(z, 0);
    assert.deepEqual(joint.flexion, { least: -10, most: 30 });
  });
});

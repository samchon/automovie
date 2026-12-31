import assert from "node:assert/strict";
import { test } from "vitest";

import type { ISkinEnvelopeInput } from "./ISkinEnvelopeInput";
import type { ISkinEnvelopeResult } from "./ISkinEnvelopeResult";
import type { ISkinEnvelopeWorkspace } from "./ISkinEnvelopeWorkspace";
import { computePoseEnvelope } from "./computePoseEnvelope";
import { createSkinEnvelopeWorkspace } from "./createSkinEnvelopeWorkspace";

type Three = readonly [number, number, number];
type Four = readonly [number, number, number, number];

/** A joint that turns by a unit quaternion and then shifts. */
interface IJoint {
  readonly turn: Four;
  readonly shift: Three;
}

const NONE: Four = [0, 0, 0, 1];
const cross = (a: Three, b: Three): Three =>
  [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const rotate = ([x, y, z, w]: Four, point: Three): Three => {
  const once: Three = cross([x, y, z], point);
  const twice: Three = cross([x, y, z], once);
  return [0, 1, 2].map((k) => point[k]! + 2 * (w * once[k]! + twice[k]!)) as unknown as Three;
};
const distance = ({ center: { x, y, z } }: ISkinEnvelopeResult, point: Three): number =>
  Math.hypot(point[0] - x, point[1] - y, point[2] - z);

function envelopeOf(
  joints: readonly IJoint[],
  center: Three,
  props: Partial<ISkinEnvelopeInput> = {},
  workspace: ISkinEnvelopeWorkspace = createSkinEnvelopeWorkspace(joints.length),
): ISkinEnvelopeResult {
  const palette: Float64Array = new Float64Array(24 * joints.length);
  for (const [at, { turn, shift }] of joints.entries()) {
    for (const [column, axis] of ([[1, 0, 0], [0, 1, 0], [0, 0, 1]] as const).entries())
      palette.set(rotate(turn, axis), 24 * at + 4 * column);
    palette.set([...shift, 1, ...turn], 24 * at + 12);
  }
  return computePoseEnvelope({
    paletteMethod: "dual-quaternion", palette, usedJoints: Int32Array.from(joints.keys()),
    restSphere: { center: { x: center[0], y: center[1], z: center[2] }, radius: 1 }, ...props,
  }, workspace)!;
}

/** Numbers in [0, 1) from a linear congruential draw. */
function prepareDraw(): () => number {
  let state: number = 1;
  return () => (state = (state * 48_271) % 2_147_483_647) / 2_147_483_647;
}

test("a reader that states no error has 64 roundings of binary64 up to eight joints, and two more for each further one", (): void => {
  const joints: IJoint[] = [{ turn: NONE, shift: [3, 0, 0] }, { turn: NONE, shift: [3, 4, 0] }];
  for (const [widest, roundings] of [[1, 64], [8, 64], [9, 66], [24, 96]] as const) {
    const stated: ISkinEnvelopeResult = envelopeOf(joints, [100, 0, 0], { widest, relativeError: roundings * 2 ** -53 });
    assert.deepEqual(envelopeOf(joints, [100, 0, 0], { widest }), stated);
    assert.notEqual(envelopeOf(joints, [100, 0, 0], { widest, relativeError: 0 }).radius, stated.radius);
  }
});

test("a stated error grows with the division through a short blend, and with the distance of the rest centre", (): void => {
  // Half a turn apart, the mean of two rotations is as long as the root of a half. The rest centre goes to x = 5 and x = 8.
  const half: IJoint[] = [{ turn: NONE, shift: [0, 0, 0] }, { turn: [0, 0, 1, 0], shift: [13, 0, 0] }];
  const error: number = 1e-3;
  const base: number = 1 + 3 * Math.SQRT2;
  const { center, radius } = envelopeOf(half, [5, 0, 0], { relativeError: error });
  assert.deepEqual(center, { x: 5, y: 0, z: 0 });
  // The error counts the image of the anchor, the sphere itself and twice the rest centre.
  assert.ok(Math.abs(radius - (base + error * Math.SQRT2 * (5 + base + 2 * 5))) < 1e-12, `${radius}`);
  // Two rotations that nearly cancel leave a sum of a hundredth. A reader that errs by a quarter of that sees no way in it.
  const angle: number = 2 * Math.asin(0.01);
  const near: IJoint[] = [
    { turn: NONE, shift: [0, 0, 0] }, { turn: [0, 0, Math.sin(angle), -Math.cos(angle)], shift: [0, 0, 0] },
  ];
  assert.ok(envelopeOf(near, [0, 0, 0], { relativeError: 0.0024 }).radius < Infinity);
  assert.equal(envelopeOf(near, [0, 0, 0], { relativeError: 0.0026 }).radius, Infinity);
});

test("the sphere holds what a reader in binary32 draws of a skin far from its origin through short blends", (): void => {
  const f = Math.fround;
  const sum = (values: readonly number[]): number => values.reduce((total, one) => f(total + f(one)), 0);
  /** Half of each joint, every step rounded to binary32. */
  const drawn = (joints: readonly IJoint[], point: Three): Three => {
    const reals: Four[] = joints.map(({ turn }) => turn.map(f) as unknown as Four);
    const duals: Four[] = joints.map(({ turn: [x, y, z, w], shift }) => {
      const side: Three = cross(shift, [x, y, z]);
      return [
        ...[0, 1, 2].map((k) => f(0.5 * (w * shift[k]! + side[k]!))),
        f(-0.5 * (shift[0] * x + shift[1] * y + shift[2] * z)),
      ] as unknown as Four;
    });
    const blend = (parts: readonly Four[]): number[] =>
      [0, 1, 2, 3].map((k) => sum(parts.map((part) => 0.5 * part[k]!)));
    const long: number = f(Math.sqrt(sum(blend(reals).map((one) => one * one))));
    const [x, y, z, w] = blend(reals).map((one) => f(one / long)) as unknown as Four;
    const [a, b, c, d] = blend(duals).map((one) => f(one / long)) as unknown as Four;
    const over = (p: Three, q: Three): Three => [
      sum([p[1] * q[2], -p[2] * q[1]]), sum([p[2] * q[0], -p[0] * q[2]]), sum([p[0] * q[1], -p[1] * q[0]]),
    ];
    const once: Three = over([x, y, z], point);
    const twice: Three = over([x, y, z], once);
    const way: Three = over([x, y, z], [a, b, c]);
    return [0, 1, 2].map((k) => sum([
      point[k]!, 2 * sum([w * once[k]!, twice[k]!]), 2 * sum([w * [a, b, c][k]!, -d * [x, y, z][k]!, way[k]!]),
    ])) as unknown as Three;
  };
  const draw: () => number = prepareDraw();
  const unit = (size: number): number[] => {
    const raw: number[] = Array.from({ length: size }, () => 2 * draw() - 1);
    return raw.map((one) => one / Math.hypot(...raw));
  };
  const centre: Three = [600, -800, 100];
  const place: Three = [3, -2, 1];
  let outside: number = 0;
  for (let pose: number = 0; pose < 200; ++pose) {
    // Both joints take the rest centre to one place, so the blend does so too and keeps every distance from it.
    const first: number[] = unit(4);
    const other: number[] = unit(4);
    const along: number = other.reduce((total, one, k) => total + one * first[k]!, 0);
    const away: number[] = other.map((one, k) => one - along * first[k]!);
    const turns: Four[] = [
      first, away.map((one, k) => Math.sin(0.2) * one / Math.hypot(...away) - Math.cos(0.2) * first[k]!),
    ] as unknown as Four[];
    const joints: IJoint[] = turns.map((turn) => {
      const turned: Three = rotate(turn, centre);
      return { turn, shift: [place[0] - turned[0], place[1] - turned[1], place[2] - turned[2]] };
    });
    const way: number[] = unit(3);
    const point: Three = centre.map((one, k) => one + way[k]!) as unknown as Three;
    const at: Three = drawn(joints, point);
    const held: ISkinEnvelopeResult = envelopeOf(joints, centre, { relativeError: 64 * 2 ** -24 });
    assert.ok(held.radius < 2, `${held.radius}`);
    assert.ok(distance(held, at) <= held.radius, `pose ${pose}: ${distance(held, at)} beyond ${held.radius}`);
    if (distance(held, at) > envelopeOf(joints, centre, { relativeError: 0 }).radius) ++outside;
  }
  assert.ok(outside > 0, "the sphere of an exact reader holds no other one");
});

test("the anchor of joint images spread in space is the one of a full search, and each joint alone stays in its sphere", (): void => {
  const draw: () => number = prepareDraw();
  const workspace: ISkinEnvelopeWorkspace = createSkinEnvelopeWorkspace(1);
  for (const count of [3, 40, 7, 3])
    for (let pose: number = 0; pose < 20; ++pose) {
      const joints: IJoint[] = Array.from({ length: count }, () => ({
        turn: NONE, shift: [4 * draw(), 4 * draw(), 4 * draw()],
      }));
      const reaches: number[] = joints.map(({ shift: [x, y, z] }) =>
        Math.max(...joints.map(({ shift: [a, b, c] }) => Math.hypot(a - x, b - y, c - z))));
      const spread: number = Math.min(...reaches);
      const [x, y, z]: Three = joints[reaches.indexOf(spread)]!.shift;
      const exact: ISkinEnvelopeResult = envelopeOf(joints, [0, 0, 0], { relativeError: 0 }, workspace);
      assert.deepEqual(exact.center, { x, y, z });
      assert.ok(Math.abs(exact.radius - 1 - spread) < 1e-12);
      const read: ISkinEnvelopeResult = envelopeOf(joints, [0, 0, 0], {}, workspace);
      const way: number[] = [draw() - 0.5, draw() - 0.5, draw() - 0.5];
      for (const { shift } of joints) {
        const alone: Three = shift.map((one, k) => one + way[k]! / Math.hypot(...way)) as unknown as Three;
        assert.ok(distance(read, alone) <= read.radius);
      }
    }
});

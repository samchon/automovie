import { assert, test } from "../../../../../../../../tooling/test-runner/src/support/unit";
import { prepareHeeled } from "./prepareHeeled";

const foot = { ankle: { x: 0, y: 0.08, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } as Parameters<typeof prepareHeeled>[0];
const ball = { x: 0, y: 0, z: 0.15 };
const distance = (a: { x: number; y: number; z: number }, b: { x: number; y: number; z: number }): number =>
  Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

test("leaves a foot the leg reaches flat unchanged", () => {
  const heeled = prepareHeeled(foot, ball, 0.9)({ x: 0, y: 0.95, z: 0.1 });
  assert.deepEqual(heeled, { ankle: foot.ankle, rotation: foot.rotation, toes: 0 });
});

test("raises the heel about the ball until the hip is exactly a leg's length from the ankle", () => {
  const hip = { x: 0, y: 1.0, z: 0.05 };
  const heeled = prepareHeeled(foot, ball, 0.9)(hip);
  assert.ok(Math.abs(distance(hip, heeled.ankle) - 0.9) < 1e-9, String(distance(hip, heeled.ankle)));
  assert.ok(Math.abs(distance(ball, heeled.ankle) - distance(ball, foot.ankle)) < 1e-12);
  assert.ok(heeled.ankle.y > foot.ankle.y);
  assert.equal(heeled.ankle.x, 0);
});

test("turns the foot and flexes the toes by the same angle", () => {
  const heeled = prepareHeeled(foot, ball, 0.9)({ x: 0, y: 1.0, z: 0.05 });
  // The rotation about the lateral axis from identity: angle = 2 acos(w).
  const angle = (2 * Math.acos(Math.min(1, Math.abs(heeled.rotation.w))) * 180) / Math.PI;
  assert.ok(heeled.toes > 0);
  assert.ok(Math.abs(angle - heeled.toes) < 1e-9, `${angle} ${heeled.toes}`);
  const a = foot.ankle;
  const b = heeled.ankle;
  const swept = (Math.acos(((a.y - ball.y) * (b.y - ball.y) + (a.z - ball.z) * (b.z - ball.z)) /
    (distance(a, ball) * distance(b, ball))) * 180) / Math.PI;
  assert.ok(Math.abs(swept - heeled.toes) < 1e-6, `${swept} ${heeled.toes}`);
});

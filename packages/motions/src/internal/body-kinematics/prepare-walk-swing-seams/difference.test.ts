import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { difference } from "./difference";

test("subtracts positions and toe angle, and slerps from identity to the relative turn", () => {
  const half = { x: 0, y: Math.sin(Math.PI / 4), z: 0, w: Math.cos(Math.PI / 4) };
  const held = { ankle: { x: 1, y: 2, z: 3 }, knee: { x: 0, y: 4, z: 0 }, rotation: half, toes: 30 };
  const free = { ankle: { x: 0.5, y: 2, z: 1 }, knee: { x: 0, y: 3, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, toes: 10 };
  const d = difference(held as never, free as never);
  assert.deepEqual([d.ankle, d.knee, d.toes], [{ x: 0.5, y: 0, z: 2 }, { x: 0, y: 1, z: 0 }, 20]);
  const start = d.turn(0);
  const end = d.turn(1);
  assert.ok(Math.abs(start.w - 1) < 1e-12 && Math.abs(start.y) < 1e-12);
  assert.ok(Math.abs(end.y - half.y) < 1e-12 && Math.abs(end.w - half.w) < 1e-12);
});

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { logarithm } from "./logarithm";

test("is zero at the identity", () => {
  const p: [number, number, number] = logarithm([
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
  ]);
  assert.ok(p.every((value: number): boolean => Math.abs(value) === 0));
});

test("returns the angle times the axis of a rotation about +Z", () => {
  const theta: number = Math.PI / 3;
  const c: number = Math.cos(theta);
  const s: number = Math.sin(theta);
  const p: [number, number, number] = logarithm([
    [c, -s, 0],
    [s, c, 0],
    [0, 0, 1],
  ]);
  assert.ok(Math.abs(p[0]) < 1e-15 && Math.abs(p[1]) < 1e-15);
  assert.ok(Math.abs(p[2] - theta) < 1e-15);
});

test("keeps the angle in [0, π] for a half turn", () => {
  // Rotation by π about +X: [[1,0,0],[0,−1,0],[0,0,−1]].
  const p: [number, number, number] = logarithm([
    [1, 0, 0],
    [0, -1, 0],
    [0, 0, -1],
  ]);
  assert.ok(Math.abs(Math.abs(p[0]) - Math.PI) < 1e-15);
  assert.ok(Math.abs(p[1]) < 1e-15 && Math.abs(p[2]) < 1e-15);
});

test("inverts Rodrigues' formula for a general rotation vector", () => {
  const p: [number, number, number] = [0.3, -0.5, 0.8];
  const angle: number = Math.hypot(...p);
  const k: number[] = p.map((value: number): number => value / angle);
  const c: number = Math.cos(angle);
  const s: number = Math.sin(angle);
  const t: number = 1 - c;
  const m: number[][] = [
    [c + k[0]! * k[0]! * t, k[0]! * k[1]! * t - k[2]! * s, k[0]! * k[2]! * t + k[1]! * s],
    [k[1]! * k[0]! * t + k[2]! * s, c + k[1]! * k[1]! * t, k[1]! * k[2]! * t - k[0]! * s],
    [k[2]! * k[0]! * t - k[1]! * s, k[2]! * k[1]! * t + k[0]! * s, c + k[2]! * k[2]! * t],
  ];
  const q: [number, number, number] = logarithm(m);
  for (let i: number = 0; i < 3; i++) assert.ok(Math.abs(q[i]! - p[i]!) < 1e-14);
});

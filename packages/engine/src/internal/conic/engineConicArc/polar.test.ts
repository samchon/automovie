import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { polar } from "./polar";

test("reads a circle as a constant radius", (): void => {
  const [R, t] = [2, 0.7];
  const [c, s] = [Math.cos(t), Math.sin(t)];
  const jet = polar([R * c, R * s, -R * s, R * c, -R * c, -R * s])!;
  assert.ok(Math.abs(jet[0] - R) < 1e-15 && Math.abs(jet[1]) < 1e-15 && Math.abs(jet[2]) < 1e-14);
});

test("reads the line x = 1 as r = sec(phi) with its two derivatives", (): void => {
  // c(t) = (1, t) at t = 1/2: r = 1/cos, r' = sin/cos^2, r'' = (1 + sin^2)/cos^3.
  const jet = polar([1, 0.5, 0, 1, 0, 0])!;
  const phi: number = Math.atan(0.5);
  const [c, s] = [Math.cos(phi), Math.sin(phi)];
  assert.ok(Math.abs(jet[0] - 1 / c) < 1e-15);
  assert.ok(Math.abs(jet[1] - s / (c * c)) < 1e-15);
  assert.ok(Math.abs(jet[2] - (1 + s * s) / c ** 3) < 1e-14);
});

test("refuses the origin and a ray that does not advance in phase", (): void => {
  assert.equal(polar([0, 0, 1, 0, 0, 0]), null);
  assert.equal(polar([1, 0, 0, -1, 0, 0]), null);
  assert.equal(polar([1, 0, 1, 0, 0, 0]), null);
});

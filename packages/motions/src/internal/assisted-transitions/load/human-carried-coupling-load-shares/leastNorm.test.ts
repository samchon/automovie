import { assert, test } from "../../../../../../../tooling/test-runner/src/support/unit";
import { nclose } from "../../../../../../../tooling/test-runner/src/support/numeric/nclose";
import { leastNorm } from "./leastNorm";

const at = (x: number, z: number) => ({ x, y: 0, z });
const balances = (w: number[], points: ReturnType<typeof at>[], centre: ReturnType<typeof at>): boolean =>
  nclose(w.reduce((a, b) => a + b, 0), 1, 1e-12) &&
  nclose(w.reduce((a, s, i) => a + s * points[i]!.x, 0), centre.x, 1e-12) &&
  nclose(w.reduce((a, s, i) => a + s * points[i]!.z, 0), centre.z, 1e-12);

test("puts all the load on a lone support", () => {
  assert.deepEqual(leastNorm([at(3, 4)], at(0, 0)), [1]);
});

test("balances force and both moments over supports spread in plan, least in norm", () => {
  const points = [at(0, 0), at(1, 0), at(0, 1), at(1, 1)];
  const centre = at(0.3, 0.6);
  const w = leastNorm(points, centre);
  assert.ok(balances(w, points, centre));
  // At the supports' mean the least-norm shares are equal.
  assert.ok(leastNorm(points, at(0.5, 0.5)).every((s) => nclose(s, 0.25, 1e-12)));
});

test("balances the one moment collinear supports can carry, along their line", () => {
  const points = [at(0, 0), at(1, 1), at(2, 2)];
  const w = leastNorm(points, at(1.5, 1.5));
  assert.ok(balances(w, points, at(1.5, 1.5)));
});

test("shares evenly among coincident supports", () => {
  assert.deepEqual(leastNorm([at(1, 1), at(1, 1)], at(5, 5)), [0.5, 0.5]);
});

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { nclose } from "../../../../../../tooling/test-runner/src/support/numeric/nclose";
import { humanCarriedCouplingLoadShares } from "./humanCarriedCouplingLoadShares";

const at = (x: number, z: number) => ({ x, y: 0, z });
const balanced = (shares: number[], points: ReturnType<typeof at>[], centre: ReturnType<typeof at>): boolean =>
  nclose(shares.reduce((a, b) => a + b, 0), 1, 1e-12) &&
  nclose(shares.reduce((a, w, i) => a + w * points[i]!.x, 0), centre.x, 1e-12) &&
  nclose(shares.reduce((a, w, i) => a + w * points[i]!.z, 0), centre.z, 1e-12);

test("shares the load by the lever rule between two supports", () => {
  const points = [at(0, 0), at(1, 0)];
  const shares = humanCarriedCouplingLoadShares(points, at(0.25, 0));
  assert.ok(nclose(shares[0]!, 0.75, 1e-12) && nclose(shares[1]!, 0.25, 1e-12));
});

test("balances force and both moments over three supports around the centre", () => {
  const points = [at(0, 0), at(1, 0), at(0, 1)];
  const centre = at(0.2, 0.3);
  const shares = humanCarriedCouplingLoadShares(points, centre);
  assert.ok(balanced(shares, points, centre));
  assert.ok(shares.every((w) => w >= 0));
});

test("unloads a support that would have to pull, carrying all on the rest", () => {
  const shares = humanCarriedCouplingLoadShares([at(0, 0), at(1, 0), at(2, 0)], at(0, 0));
  assert.ok(shares.every((w) => w >= 0));
  assert.ok(nclose(shares.reduce((a, b) => a + b, 0), 1, 1e-12));
});

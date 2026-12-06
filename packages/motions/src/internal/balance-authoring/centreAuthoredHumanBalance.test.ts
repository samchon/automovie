import { AutoMovieEngineGravity } from "@automovie/engine";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import type { IAuthoredHumanBalanceRead } from "./IAuthoredHumanBalanceRead";
import { centreAuthoredHumanBalance } from "./centreAuthoredHumanBalance";

const reading = {
  placed: { centre: { x: 0.1, y: 1.1, z: 0 } },
  hull: [
    { x: 0, y: 0.1, z: 0 },
    { x: 1, y: 0.1, z: 0 },
    { x: 0, y: 0.1, z: 1 },
  ],
} as unknown as IAuthoredHumanBalanceRead;

test("pendulums at the root of gravity over the centre's height above the hull's mean floor", () => {
  const centred = centreAuthoredHumanBalance(reading, undefined);
  assert.ok(nclose(centred.omega, Math.sqrt(AutoMovieEngineGravity.STANDARD), 1e-12));
  assert.deepEqual(centred.extrapolated, reading.placed.centre);
});

test("extrapolates the centre by its floor velocity over omega, the capture point", () => {
  const centred = centreAuthoredHumanBalance(reading, { x: 0.5, y: 9, z: -0.2 });
  assert.ok(nclose(centred.extrapolated.x, 0.1 + 0.5 / centred.omega, 1e-12));
  assert.equal(centred.extrapolated.y, 1.1);
  assert.ok(nclose(centred.extrapolated.z, -0.2 / centred.omega, 1e-12));
});

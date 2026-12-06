import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieArchetypeMass } from "../../core/AutoMovieArchetypeMass";
import { combineMassArchetype } from "./combineMassArchetype";

const ORIGIN: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

test("combines coincident distant bodies at their own centre without an m x overflow", (): void => {
  const combined = combineMassArchetype([placed(1e200, ORIGIN, { x: 1e200, y: 0, z: 0 }), placed(1e200, ORIGIN, { x: 1e200, y: 0, z: 0 })]);
  assert.equal(combined.mass, 2e200);
  assert.equal(combined.centerOfMass.x, 1e200);
  assert.equal(combined.inertia.xx, 2);
  assert.equal(combined.inertia.yy, 2);
});

test("keeps a finite weighted mean at extreme masses and positions", (): void => {
  const rescued = combineMassArchetype([placed(1e300, ORIGIN, ORIGIN), placed(1e-300, { x: 1e300, y: 0, z: 0 }, ORIGIN)]);
  assert.ok(Math.abs(rescued.centerOfMass.x / 1e-300 - 1) <= 1e-12, `${rescued.centerOfMass.x}`);
  const far: IAutoMovieVector3 = { x: Number.MAX_VALUE, y: 0, z: 0 };
  assert.equal(combineMassArchetype([placed(1, ORIGIN, far), placed(1, ORIGIN, far)]).centerOfMass.x, Number.MAX_VALUE);
});

test("refuses a total mass or tensor whose exact sum overflows", (): void => {
  assert.throws(() => combineMassArchetype([placed(Number.MAX_VALUE, ORIGIN, ORIGIN), placed(Number.MAX_VALUE, ORIGIN, ORIGIN)]));
  // MAX_VALUE's ULP is 2^971, so three 2^969 terms add 3/4 ULP: past the overflow midpoint.
  for (const axis of ["mass", "tensor"] satisfies ("mass" | "tensor")[])
    assert.throws(
      () =>
        combineMassArchetype(
          [Number.MAX_VALUE, 2 ** 969, 2 ** 969, 2 ** 969].map(
            (value: number): AutoMovieArchetypeMass.IPlaced => ({
              properties: {
                mass: axis === "mass" ? value : 1,
                centerOfMass: ORIGIN,
                inertia: {
                  xx: axis === "tensor" ? value : 1,
                  yy: axis === "tensor" ? value : 1,
                  zz: axis === "tensor" ? value : 1,
                  xy: 0,
                  xz: 0,
                  yz: 0,
                },
              },
              placement: { translation: ORIGIN, rotation: { x: 0, y: 0, z: 0, w: 1 } },
            }),
          ),
        ),
      axis,
    );
});

/**
 * A body with a unit diagonal tensor at its own centre, placed by translation.
 */
function placed(mass: number, centre: IAutoMovieVector3, at: IAutoMovieVector3): AutoMovieArchetypeMass.IPlaced {
  return {
    properties: { mass, centerOfMass: centre, inertia: { xx: 1, yy: 1, zz: 1, xy: 0, xz: 0, yz: 0 } },
    placement: { translation: at, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  };
}

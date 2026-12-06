import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { admitArchetypeMassRecord } from "./admitArchetypeMassRecord";

const CENTRE = { x: 0, y: 0, z: 0 };

test("admits negative products of inertia, which an asymmetric body has", (): void => {
  assert.doesNotThrow(() =>
    admitArchetypeMassRecord({ mass: 1, centerOfMass: CENTRE, inertia: { xx: 1, yy: 1, zz: 0, xy: -0.5, xz: -0.25, yz: 0.1 } }),
  );
});

test("refuses a negative axis moment and a nonpositive mass", (): void => {
  for (const axis of ["xx", "yy", "zz"] satisfies ("xx" | "yy" | "zz")[])
    assert.throws(
      () =>
        admitArchetypeMassRecord({
          mass: 1,
          centerOfMass: CENTRE,
          inertia: { xx: 1, yy: 1, zz: 1, xy: 0, xz: 0, yz: 0, [axis]: -1e-300 },
        }),
      Error,
      axis,
    );
  assert.throws(
    () => admitArchetypeMassRecord({ mass: 0, centerOfMass: CENTRE, inertia: { xx: 1, yy: 1, zz: 1, xy: 0, xz: 0, yz: 0 } }),
    Error,
  );
});

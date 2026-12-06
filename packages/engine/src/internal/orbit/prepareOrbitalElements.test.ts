import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { prepareOrbitalElements } from "./prepareOrbitalElements";
import { prepareOrbitalPerifocal } from "./prepareOrbitalPerifocal";
import { prepareOrbitalState } from "./prepareOrbitalState";

describe("prepareOrbitalElements", () => {
  const mu: number = 3.986004418e14;

  test("round-trips an inclined ellipse from its state", () => {
    const want = { p: 7e6, ecc: 0.2, inc: 0.6, raan: 1.2, argp: 2.1, nu: -0.7 };
    const { position, velocity } = prepareOrbitalState(mu, want.p, want.ecc, prepareOrbitalPerifocal(want.inc, want.raan, want.argp))(want.nu);
    const got = prepareOrbitalElements(mu)(position, velocity);
    assert.ok(nclose(got.p / want.p, 1, 1e-12));
    for (const key of ["ecc", "inc", "raan", "argp", "nu"] as const) assert.ok(nclose(got[key], want[key], 1e-9), key);
  });

  test("puts the node and periapsis at zero for an equatorial circle and reads its longitude", () => {
    const r: number = 7e6;
    const got = prepareOrbitalElements(mu)({ x: r, y: 0, z: 0 }, { x: 0, y: 0, z: -Math.sqrt(mu / r) });
    assert.equal(got.raan, 0);
    assert.equal(got.argp, 0);
    assert.ok(got.ecc < 1e-8);
    assert.ok(nclose(got.nu, Math.PI / 2, 1e-12));
  });
});

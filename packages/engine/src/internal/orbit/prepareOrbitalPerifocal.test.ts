import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { prepareOrbitalPerifocal } from "./prepareOrbitalPerifocal";

describe("prepareOrbitalPerifocal", () => {
  const dot = (a: IAutoMovieVector3, b: IAutoMovieVector3): number => a.x * b.x + a.y * b.y + a.z * b.z;

  test("puts an equatorial orbit's normal on world +Y and periapsis on world +Z", () => {
    const axes = prepareOrbitalPerifocal(0, 0, 0);
    assert.deepEqual(axes.normal, { x: -0, y: 1, z: 0 });
    assert.deepEqual(axes.periapsis, { x: 0, y: 0, z: 1 });
    assert.deepEqual(axes.quadrature, { x: 1, y: 0, z: -0 });
  });

  test("keeps a right-handed orthonormal basis tilted by the inclination", () => {
    const axes = prepareOrbitalPerifocal(0.7, 1.9, -0.4);
    for (const [a, b] of [[axes.periapsis, axes.quadrature], [axes.quadrature, axes.normal], [axes.normal, axes.periapsis]] as const)
      assert.ok(nclose(dot(a, b), 0, 1e-15));
    for (const v of [axes.periapsis, axes.quadrature, axes.normal]) assert.ok(nclose(dot(v, v), 1, 1e-15));
    assert.ok(nclose(axes.normal.y, Math.cos(0.7), 1e-15));
    const p = axes.periapsis;
    const q = axes.quadrature;
    const n = axes.normal;
    assert.ok(nclose(p.y * q.z - p.z * q.y, n.x, 1e-15));
    assert.ok(nclose(p.z * q.x - p.x * q.z, n.y, 1e-15));
    assert.ok(nclose(p.x * q.y - p.y * q.x, n.z, 1e-15));
  });
});

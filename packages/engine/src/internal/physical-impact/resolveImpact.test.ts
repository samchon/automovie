import type { IAutoMovieImpactBodyState, IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import { resolveImpact } from "./resolveImpact";

describe("resolveImpact", () => {
  const rest: IAutoMovieImpactBodyState = {
    mass: 1,
    velocity: point(),
    restitution: 0.2,
    hardness: 0.5,
    penetrability: 0.1,
  };
  const normal = point(0, 0, 1);

  it("shares a normal impact inelastically and leaves tangential speed alone", () => {
    // Equal masses, perfectly inelastic: j = m·v/2 = 5 along the normal.
    const impact = resolveImpact({ ...rest, velocity: point(2, 0, 10) }, rest, normal);
    assert.equal(impact.kind, "deflect");
    assert.equal(impact.speed, 10);
    assert.deepEqual(impact.impulse, point(0, 0, 5));
    assert.deepEqual(impact.velocityA, point(2, 0, 5));
    assert.deepEqual(impact.velocityB, point(0, 0, 5));
  });

  it("applies restitution to a hard collision", () => {
    // e = 0.9 × 0.9 = 0.81, so jn = (1 + e)·10/2 = 9.05 leaves 0.95 and 9.05.
    const hard: IAutoMovieImpactBodyState = { ...rest, restitution: 0.9, hardness: 0.9 };
    const impact = resolveImpact({ ...hard, velocity: point(0, 0, 10) }, hard, normal);
    assert.equal(impact.kind, "bounce");
    close(impact.velocityA.z, 0.95);
    close(impact.velocityB.z, 9.05);
  });

  it("requires both speed and penetrability for partial impulse transfer", () => {
    const soft: IAutoMovieImpactBodyState = { ...rest, mass: 75, penetrability: 0.9 };
    const fast: IAutoMovieImpactBodyState = { ...rest, mass: 0.08, velocity: point(0, 0, 40) };
    const inverseMass = 1 / fast.mass + 1 / soft.mass;
    const through = resolveImpact(fast, soft, normal);
    assert.equal(through.kind, "through");
    close(through.impulse.z, (0.3 * 40) / inverseMass);
    for (const [speed, penetrability] of [[10, 0.9], [40, 0.7]] as const) {
      const embed = resolveImpact(
        { ...fast, velocity: point(0, 0, speed) },
        { ...soft, penetrability },
        normal,
      );
      assert.equal(embed.kind, "embed");
      close(embed.impulse.z, speed / inverseMass);
    }
  });

  it("leaves separating bodies without an impulse", () => {
    const impact = resolveImpact({ ...rest, velocity: point(0, 0, -5) }, rest, normal);
    assert.equal(impact.kind, "deflect");
    assert.deepEqual(impact.impulse, point());
    assert.deepEqual(impact.velocityA, point(0, 0, -5));
  });

  it("refuses invalid mass, material coefficients and normals", () => {
    assert.throws(() => resolveImpact(rest, rest, point()), /normal must be non-zero/);
    for (const invalid of [
      { ...rest, mass: 0 },
      { ...rest, mass: -1 },
      ...(["restitution", "hardness", "penetrability"] as const).flatMap((field) =>
        [-0.1, 1.1].map((value) => ({ ...rest, [field]: value })),
      ),
    ]) {
      assert.throws(() => resolveImpact(invalid, rest, normal), RangeError);
      assert.throws(() => resolveImpact(rest, invalid, normal), RangeError);
    }
  });
});

function point(x = 0, y = 0, z = 0): IAutoMovieVector3 {
  return { x, y, z };
}

function close(actual: number, expected: number): void {
  assert.ok(Math.abs(actual - expected) <= 1e-12, `${actual} vs ${expected}`);
}

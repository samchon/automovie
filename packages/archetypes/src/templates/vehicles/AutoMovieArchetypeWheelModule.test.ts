import assert from "node:assert/strict";
import { test } from "vitest";

import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { AutoMovieArchetypeWheelModule } from "./AutoMovieArchetypeWheelModule";

test("wheel module carries a road wheel and its mark about the axle", () => {
  const wheel = AutoMovieArchetypeWheelModule.compose({
    hub: AutoMovieArchetypeWheelModule.hub(),
    wheel: AutoMovieArchetypeWheelModule.tyre(),
    band: { radius: 0.3, interval: [0.02, 0.18], material: "rubber" },
  });
  const fixture = openPartFixture({ wheel });
  try {
    const at = (state: Readonly<Record<string, number>>) => fixture.port("wheel", "mark", state).at;
    const near = (actual: readonly number[], expected: readonly number[]) =>
      expected.forEach((value, axis) =>
        assert.ok(Math.abs(actual[axis]! - value) <= 1e-6, `${axis}: ${actual[axis]} vs ${value}`),
      );
    near(at({}), [0.3, 0.13, 0]);
    near(at({ spin: 90 }), [0, 0.13, -0.3]);
    near(at({ spin: 450 }), [0, 0.13, -0.3]);
  } finally {
    fixture.close();
  }
});

test("wheel module swivels and rolls a braked caster and turns a helm", () => {
  const fixture = openPartFixture({
    caster: AutoMovieArchetypeWheelModule.caster({ braked: true }),
    helm: AutoMovieArchetypeWheelModule.helm({ range: [-360, 360] }),
  });
  try {
    const caster = fixture.port("caster", "mark", { swivel: 90, roll: 90 }).at;
    assert.ok(Math.abs(caster[0] + 0.09) <= 1e-6);
    assert.ok(Math.abs(caster[1] + 0.085) <= 1e-6);
    assert.ok(Math.abs(caster[2]) <= 1e-6);
    const helm = fixture.port("helm", "mark", { steer: 90 }).at;
    assert.ok(Math.abs(helm[0]) <= 1e-6);
    assert.ok(Math.abs(helm[1] - 1.25) <= 1e-6);
  } finally {
    fixture.close();
  }
});

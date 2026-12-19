import assert from "node:assert/strict";
import { nclose } from "@automovie/config";
import { describe, test } from "vitest";

import { AutoMovieArchetypeProjectile } from "./AutoMovieArchetypeProjectile";

describe("AutoMovieArchetypeProjectile.flight", (): void => {
  test("reads a musket ball's 0.47 drag from its cross-section and no soil restitution", (): void => {
    const radius: number = 0.01;
    const flight = AutoMovieArchetypeProjectile.flight("ball", radius);
    assert.ok(flight.drag !== undefined);
    assert.ok(nclose(flight.drag.coefficient, 0.47, 1e-12));
    assert.ok(nclose(flight.drag.area, Math.PI * radius * radius, 1e-9));
    assert.equal(flight.restitution, undefined);
  });

  test("reads an arrow's drag as 1.5 of its shaft section and a bolt no drag", (): void => {
    const radius: number = 0.005;
    const arrow = AutoMovieArchetypeProjectile.flight("arrow", radius);
    assert.ok(arrow.drag !== undefined);
    assert.ok(nclose(arrow.drag.coefficient, 1.5, 1e-12));
    assert.ok(nclose(arrow.drag.area, Math.PI * radius * radius, 1e-9));
    assert.equal(arrow.restitution, undefined);
    const bolt = AutoMovieArchetypeProjectile.flight("bolt", radius);
    assert.equal(bolt.drag, undefined);
    assert.equal(bolt.restitution, undefined);
  });

  test("gives iron shot and a grenade the same provisional soil restitution as a stone", (): void => {
    for (const kind of ["roundShot", "grenade", "stone"] as const) {
      const flight = AutoMovieArchetypeProjectile.flight(kind, 0.05);
      assert.ok(flight.restitution !== undefined, kind);
      assert.ok(nclose(flight.restitution!, 0.30, 1e-12), kind);
      assert.ok(flight.drag !== undefined, kind);
      assert.ok(nclose(flight.drag!.coefficient, 0.47, 1e-12), kind);
    }
  });
});

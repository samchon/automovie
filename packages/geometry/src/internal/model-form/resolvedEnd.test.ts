import assert from "node:assert/strict";
import { test } from "vitest";

import { linearForms } from "./linearForms";
import { resolvedEnd } from "./resolvedEnd";

test("a walled strut casts the end of an inclined rail onto its local support plane", (): void => {
  const rail = {
    part: null,
    offset: { x: 0.25, y: 1, z: -0.5 },
    turn: { x: -30 },
    reach: { z: 2 },
  };
  const foot = {
    part: null,
    cast: {
      from: rail,
      toward: { x: 0, y: -1, z: 0 },
      stop: { plane: { part: null, offset: { y: 0.125 } } },
    },
  };
  const [sector] = linearForms({
    type: "strut",
    from: foot,
    to: rail,
    wall: { from: { outer: 0.125 }, to: { outer: 0.125 } },
  });
  assert.ok(sector?.strutWall);
  const { translation } = sector.frame;
  assert.equal(translation.x, 0.25);
  assert.ok(Math.abs(translation.z - (Math.sqrt(3) - 0.5)) < 1e-12);
  assert.ok(Math.abs(translation.y - 1.0625) < 1e-12);
  const [bottom, top] = sector.strutWall.stations;
  assert.ok(Math.abs(translation.y + bottom!.y - 0.125) < 1e-12);
  assert.ok(Math.abs(translation.y + top!.y - 2) < 1e-12);
});

test("a local cast inherits the stop frame and rejects missed or external stops", (): void => {
  const cast = {
    from: { part: null, offset: { x: 2, y: 1 } },
    toward: { x: -1, y: 0, z: 0 },
    stop: { plane: { part: null, turn: { z: 90 } } },
  };
  const end = resolvedEnd({ part: null, cast, reach: { y: 0.25 } });
  assert.ok(Math.abs(end.x + 0.25) < 1e-12);
  assert.ok(Math.abs(end.y - 1) < 1e-12);
  assert.throws(
    () => resolvedEnd({ part: null, cast: { ...cast, stop: { plane: { part: null } } } }),
    /No finite intersection/,
  );
  assert.throws(
    () => resolvedEnd({ part: null, cast: { ...cast, stop: { plane: { part: "outside" } } } }),
    /Resolve bar endpoints/,
  );
});

test("resolves leaf-local anchor offset, facing, turn, and reach identically to modelAnchor", (): void => {
  // Plain offset fast-path.
  assert.deepEqual(resolvedEnd({ part: null, offset: { x: 0.2, y: 0.3, z: -0.4 } }), {
    x: 0.2,
    y: 0.3,
    z: -0.4,
  });

  // Leaning sawhorse leg: offset at foot (x, 0, z), facing toward ridge (0, middle, -z), reach along +Y.
  const x = 0.45;
  const z = 0.3;
  const middle = 0.4; // 3-4-5 triangle: leg length = 0.5
  const rise = 0.25; // halfway up the leaning leg
  const rungEnd = resolvedEnd({
    part: null,
    offset: { x, z },
    facing: { out: { x: 0, y: middle, z: -z } },
    reach: { y: rise },
  });
  assert.ok(Math.abs(rungEnd.x - x) <= 1e-12);
  assert.ok(Math.abs(rungEnd.y - 0.2) <= 1e-12, `expected y=0.2, got ${rungEnd.y}`);
  assert.ok(Math.abs(rungEnd.z - 0.15) <= 1e-12, `expected z=0.15, got ${rungEnd.z}`);

  // Turn + reach: +90 deg about Z maps +Y to -X.
  const turned = resolvedEnd({
    part: null,
    offset: { x: 1, y: 0, z: 0 },
    turn: { z: 90 },
    reach: { y: 0.5 },
  });
  assert.ok(Math.abs(turned.x - 0.5) <= 1e-12);
  assert.ok(Math.abs(turned.y) <= 1e-12);
  assert.ok(Math.abs(turned.z) <= 1e-12);

  // Rejects non-null part, conflicting turn+facing, and unresolved until.
  assert.throws(() => resolvedEnd({ part: "other" }), /Resolve bar endpoints/);
  assert.throws(
    () =>
      resolvedEnd({
        part: null,
        turn: { z: 90 },
        facing: { out: { x: 0, y: 1, z: 0 } },
        reach: { y: 0.1 },
      }),
    /takes one turn/,
  );
});

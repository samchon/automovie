import assert from "node:assert/strict";
import { test } from "vitest";

import { playSquat } from "../test/playSquat";
import type { IRelationForce } from "./IRelationForce";
import { bearLoads } from "./bearLoads";
import { createContext } from "./createContext";
import { prepareBearingMeasure } from "./prepareBearingMeasure";
import { readRelationForces } from "./readRelationForces";

test("an unknown force leaves only the joints inward of its link open", () => {
  const context = createContext(playSquat(), null);
  const measure = prepareBearingMeasure(context);
  const { weigh, read } = measure.at(0.5, "right");
  const body = weigh(1);
  assert.ok(typeof body !== "string");
  const joined = readRelationForces(context, read, 0.5, "right", 1, measure);
  assert.ok(typeof joined !== "string");
  assert.equal(joined.length, 1);
  const pad = joined[0]!;
  assert.equal(pad.b.body, 1);
  const { gravity, tolerance } = context.staging.staging;
  const weight = -gravity.y;
  const forceAt = (link: number, upward: number | null): IRelationForce => ({
    ...pad, b: { ...pad.b, link },
    pass: () => upward === null ? null : {
      point: pad.place, force: { x: 0, y: upward, z: 0 }, moment: { x: 0, y: 0, z: 0 },
    },
  });
  const loads = (force: IRelationForce) => bearLoads(body, true, [force], gravity, tolerance.distance);
  // At half a second both accelerations vanish. Each slide carries one kilogram.
  for (const [link, open] of [[0, []], [1, [1]], [2, [2, 1]]] as const) {
    const missing = loads(forceAt(link, null));
    assert.equal(missing.borne, false);
    assert.deepEqual(missing.open, new Set(open));
    assert.deepEqual([...missing.loads], [2 * weight, weight]);
    const zero = loads(forceAt(link, 0));
    assert.equal(zero.borne, true);
    assert.deepEqual(zero.loads, missing.loads);
    assert.equal(zero.open.size, 0);
  }
  const supported = loads(forceAt(2, weight));
  assert.deepEqual([...supported.loads], [weight, 0]);
  assert.equal(supported.open.size, 0);
});

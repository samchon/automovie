import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import {
  AutoMoviePhysicsClearancePreparing,
  AutoMoviePhysicsClearanceProof,
} from "@automovie/physics";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { admitLinkWindow } from "./admitLinkWindow";

describe("Interval crossing admissibility over moving portals and obstructions (#8813)", (): void => {
  test("complements Physics continuous clearance breach spans over [0, 4) without static timestamp sampling", (): void => {
    const identity = AutoMovieGeometryQuaternion.identity();
    const sphere = {
      kind: "sphere" as const,
      id: "ball",
      material: "m",
      radius: 0.25,
      transform: { position: { x: 0, y: 0, z: 0 }, rotation: identity },
    };
    const prepared = AutoMoviePhysicsClearancePreparing.prepare({
      links: [
        { parent: -1, line: null, solids: [sphere] },
        { parent: -1, line: null, solids: [sphere] },
      ],
    });
    assert.ok(prepared.success);
    const interval = { start: 0, end: 4 };
    // Portal doorway sits at x = 2; a moving barrier sweeps across x = 0 -> 4 over [0, 4] (1 m/s).
    // Two spheres of radius 0.25 m breach clearance 0 m when |x - 2| < 0.5, i.e. t in (1.5, 2.5).
    const proved = AutoMoviePhysicsClearanceProof.prove({
      bodies: prepared.value,
      pairs: [{ type: "apart", a: 0, b: 1, gap: 0 }],
      domain: [{ from: 0, to: 4 }],
      until: "whole",
      most: 1000,
      slack: 0.001,
      resolution: Float64Array.of(0.001),
      place(at, out) {
        const t: number = at[0]!;
        out.set([2, 0, 0, 0, 0, 0, 1], 0);
        out.set([t, 0, 0, 0, 0, 0, 1], 7);
      },
      vary(from, to, out) {
        const dt: number = to[0]! - from[0]!;
        out.set([0, 0, 0], 0);
        out.set([dt, 0, 0], 3);
      },
    });
    assert.ok(proved.success);
    const pairResult = proved.value[0]!;
    assert.equal(pairResult.type, "below");
    const blocked = pairResult.spans.map(({ from, to }) => ({
      start: from[0]!,
      end: to[0]!,
    }));
    assert.equal(blocked.length, 1);

    // A 1.2 s crossing fits in BOTH [0, ~1.5) and (~2.5, 4).
    const fits = admitLinkWindow({ domain: interval, crossingSeconds: 1.2, blocked });
    assert.equal(fits.admitted, true);
    assert.equal(fits.windows.length, 2);
    assert.equal(fits.earliest, 0);
    assert.ok(Math.abs(fits.windows[0]!.end - 1.5) <= 0.01);
    assert.ok(Math.abs(fits.windows[1]!.start - 2.5) <= 0.01);

    // A 1.6 s crossing fits in neither window and is rejected.
    const tooSlow = admitLinkWindow({ domain: interval, crossingSeconds: 1.6, blocked });
    assert.equal(tooSlow.admitted, false);
    assert.deepEqual(tooSlow.windows, []);
    assert.equal(tooSlow.earliest, null);

    // Moving endpoint open window [1.2, 3.6) combined with the breach (1.5, 2.5) leaves only (~2.5, 3.6) for a 0.8 s crossing.
    const movingEndpoint = admitLinkWindow({
      domain: interval,
      crossingSeconds: 0.8,
      open: [{ start: 1.2, end: 3.6 }],
      blocked,
    });
    assert.equal(movingEndpoint.admitted, true);
    assert.equal(movingEndpoint.windows.length, 1);
    assert.ok(Math.abs(movingEndpoint.earliest! - 2.5) <= 0.01);
    assert.equal(movingEndpoint.windows[0]!.end, 3.6);
  });

  test("fails closed on overlapping blocked or undecided intervals and handles unsorted inputs", (): void => {
    const result = admitLinkWindow({
      domain: { start: 0, end: 5 },
      crossingSeconds: 0.5,
      open: [
        { start: 3, end: 5 },
        { start: 0.5, end: 2.5 },
        { start: 2, end: 3.2 },
      ],
      blocked: [
        { start: 3.8, end: 4.6 },
        { start: 1, end: 2.2 },
        { start: 2.0, end: 2.4 },
      ],
    });
    // Merged open: [0.5, 5]; merged blocked: [1, 2.4], [3.8, 4.6].
    // Free: [0.5, 1] (0.5s), [2.4, 3.8] (1.4s), [4.6, 5] (0.4s < 0.5s rejected).
    assert.equal(result.admitted, true);
    assert.deepEqual(result.windows, [
      { start: 0.5, end: 1 },
      { start: 2.4, end: 3.8 },
    ]);
    assert.equal(result.earliest, 0.5);
  });
});

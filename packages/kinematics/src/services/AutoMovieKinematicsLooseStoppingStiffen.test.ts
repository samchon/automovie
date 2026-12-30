import type { IAutoMovieRig, IAutoMovieStaging } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { CLOTHED_RIG } from "../internal/test/CLOTHED_RIG";
import { acceptStaged } from "../internal/test/acceptStaged";
import { readStaged } from "../internal/test/readStaged";
import { AutoMovieKinematicsLooseStopping } from "./AutoMovieKinematicsLooseStopping";

describe("AutoMovieKinematicsLooseStopping.stiffen controls", (): void => {
  const still = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };

  test("skips rigid and joint-only bodies, keeps cord/sheet rest shapes across unrelated rigs, and guards zero-length intervals", (): void => {
    const rigidRig: IAutoMovieRig = {
      type: "rig",
      id: "stone",
      links: [{ id: "root", mass: null, solids: [] }],
    };
    const mixedLooseRig: IAutoMovieRig = {
      type: "rig",
      id: "pendulum-banner",
      materials: [{ id: "silk", friction: 0.5 }],
      links: [
        { id: "pole", mass: null, solids: [] },
        { id: "flap", mass: null, solids: [] },
      ],
      joints: [{
        id: "hinge",
        parent: "pole",
        child: "flap",
        frame: still,
        motion: {
          type: "axes",
          axes: [{ id: "swing", motion: "turn", direction: { x: 0, y: 0, z: 1 }, range: { least: -45, most: 45 }, rest: 0 }],
        },
      }],
      loose: [
        { type: "joints", id: "passive-flap", joints: ["hinge"] },
        {
          type: "cord",
          id: "tassel",
          material: "silk",
          closed: false,
          radius: 0.01,
          density: 0.1,
          stretch: null,
          bend: 0.1,
          twist: 0,
          damping: 0.5,
          rest: Float64Array.of(0, 0, 0, 0, -0.5, 0),
          fixed: [{ link: "pole", points: Uint32Array.of(0) }],
        },
      ],
    };

    const declared: IAutoMovieStaging = {
      type: "staging",
      id: "stiffen-mixed",
      tolerance: { distance: 1e-3, angle: 0.1, time: 1e-3 },
      gravity: { x: 0, y: -9.81, z: 0 },
      clearance: null,
      end: { type: "instant", id: "end" },
      bodies: [
        { id: "stone", rig: rigidRig, start: { in: { type: "world" }, place: still } },
        { id: "person", rig: CLOTHED_RIG, start: { in: { type: "world" }, place: still } },
        { id: "banner", rig: mixedLooseRig, start: { in: { type: "world" }, place: still } },
      ],
      statements: [
        { type: "instant", id: "start", at: { type: "second", second: 0 } },
        { type: "instant", id: "end", at: { type: "second", second: 2 } },
      ],
    };

    const staging = acceptStaged(readStaged(declared));
    const regular = AutoMovieKinematicsLooseStopping.stiffen(staging, { seconds: Float64Array.of(0, 2) });
    assert.deepEqual(regular.map(({ body }) => body), [1, 2]);
    // CLOTHED_RIG keeps its sheet + cord; banner omits its "joints" part (index 0) and keeps only cord (index 1).
    assert.equal(regular[0]!.parts.length, 2);
    assert.deepEqual(regular[1]!.parts.map(({ part, points, step }) => ({ part, points, step })), [
      { part: 1, points: 2, step: 2 },
    ]);

    // Zero-length interval retains positive step === 1.
    const zeroSpan = AutoMovieKinematicsLooseStopping.stiffen(staging, { seconds: Float64Array.of(3, 3) });
    assert.equal(zeroSpan[0]!.parts[0]!.step, 1);
    assert.equal(zeroSpan[1]!.parts[0]!.step, 1);

    // Rigid-only staging skips reading seconds entirely.
    let secondReads = 0;
    const rigidOnly = acceptStaged(readStaged({ ...declared, bodies: [declared.bodies[0]!] }));
    const watchedSeconds = new Proxy(Float64Array.of(0, 2), {
      get(target, prop, receiver) {
        if (typeof prop === "string" && /^\d+$/.test(prop)) ++secondReads;
        return Reflect.get(target, prop, receiver);
      },
    });
    assert.deepEqual(AutoMovieKinematicsLooseStopping.stiffen(rigidOnly, { seconds: watchedSeconds }), []);
    assert.equal(secondReads, 0);

    // Restore parity matches initial output bit-for-bit.
    assert.deepEqual(AutoMovieKinematicsLooseStopping.stiffen(staging, { seconds: Float64Array.of(0, 2) }), regular);
  });
});
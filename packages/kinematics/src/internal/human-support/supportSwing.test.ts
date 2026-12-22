import { nclose, vclose } from "@automovie/config";
import {
  AutoMovieGeometryMotionSampling as Sampling,
  AutoMovieGeometryQuaternion as Q,
} from "@automovie/geometry";
import type { IAutoMovieRigidTransform as Frame } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { FOOT_BEARING } from "./FOOT_BEARING";
import { supportSwing } from "./supportSwing";

const identity: Frame = { position: { x: 0, y: 0, z: 0 }, rotation: Q.identity() };

test("clearFloor holds horizontal position and rotation fixed inside FOOT_BEARING for quintic and cubic swings", (): void => {
  const yaw = Q.prepareAxisAngle({ x: 0, y: 1, z: 0 })(45);
  const cases: readonly {
    label: string;
    from: Frame;
    to: Frame;
    lift: number;
    rest?: Sampling.IMinimumJerk;
  }[] = [
    {
      label: "level quintic",
      from: identity,
      to: { position: { x: 0.2, y: 0, z: 0.6 }, rotation: yaw },
      lift: 0.06,
      rest: Sampling.prepareMinimumJerk(),
    },
    {
      label: "uphill quintic",
      from: identity,
      to: { position: { x: 0, y: 0.18, z: 0.45 }, rotation: yaw },
      lift: 0.06,
      rest: Sampling.prepareMinimumJerk(),
    },
    {
      label: "downhill quintic",
      from: { position: { x: 0, y: 0.2, z: 0 }, rotation: Q.identity() },
      to: { position: { x: 0, y: 0, z: 0.45 }, rotation: yaw },
      lift: 0.06,
      rest: Sampling.prepareMinimumJerk(),
    },
    {
      label: "level cubic",
      from: identity,
      to: { position: { x: 0.15, y: 0, z: 0.5 }, rotation: yaw },
      lift: 0.06,
    },
  ];

  for (const { label, from, to, lift, rest } of cases) {
    const swing = supportSwing(from, to, 1, 2, lift, rest, undefined, true);
    if (swing === undefined) throw new Error(`expected valid swing for ${label}`);
    for (let step: number = 0; step <= 200; ++step) {
      const t: number = 1 + step / 200;
      const sample: {
        frame: Frame;
        velocity: { x: number; y: number; z: number };
        phase: number;
      } = swing(t);
      const pos = sample.frame.position;
      if (t < 1.5 && pos.y <= from.position.y + FOOT_BEARING) {
        assert.ok(
          nclose(pos.x, from.position.x, 1e-12) && nclose(pos.z, from.position.z, 1e-12),
          `${label} skated on takeoff at t=${t}: y=${pos.y - from.position.y}, pos=(${pos.x},${pos.z})`,
        );
        assert.equal(sample.velocity.x, 0, `${label} nonzero vx on takeoff at t=${t}`);
        assert.equal(sample.velocity.z, 0, `${label} nonzero vz on takeoff at t=${t}`);
        assert.ok(
          Q.angle(sample.frame.rotation, from.rotation) <= 1e-12,
          `${label} rotated on takeoff inside FOOT_BEARING at t=${t}`,
        );
      }
      if (t > 1.5 && pos.y <= to.position.y + FOOT_BEARING) {
        assert.ok(
          nclose(pos.x, to.position.x, 1e-12) && nclose(pos.z, to.position.z, 1e-12),
          `${label} skated on landing at t=${t}: y=${pos.y - to.position.y}, pos=(${pos.x},${pos.z})`,
        );
        assert.equal(sample.velocity.x, 0, `${label} nonzero vx on landing at t=${t}`);
        assert.equal(sample.velocity.z, 0, `${label} nonzero vz on landing at t=${t}`);
        assert.ok(
          Q.angle(sample.frame.rotation, to.rotation) <= 1e-12,
          `${label} rotated on landing inside FOOT_BEARING at t=${t}`,
        );
      }
    }
    assert.ok(vclose(swing(1).frame.position, from.position, 1e-12));
    assert.ok(vclose(swing(2).frame.position, to.position, 1e-12));
  }
});

test("passing swing clears FOOT_BEARING vertically on both takeoff and landing", (): void => {
  const from: Frame = { position: { x: 0, y: 0, z: -0.3 }, rotation: Q.identity() };
  const to: Frame = { position: { x: 0, y: 0, z: 0.3 }, rotation: Q.identity() };
  const pass = {
    before: { x: 0.2, y: 0, z: -0.3 },
    apex: { x: 0.2, y: 0, z: 0 },
    after: { x: 0.2, y: 0, z: 0.3 },
  };
  const swing = supportSwing(from, to, 0, 1, 0.06, undefined, pass, true);
  if (swing === undefined) throw new Error("expected valid passing swing");
  for (let step: number = 0; step <= 200; ++step) {
    const t: number = step / 200;
    const pos = swing(t).frame.position;
    if (t < 0.5 && pos.y <= FOOT_BEARING) {
      assert.ok(nclose(pos.x, from.position.x, 1e-12) && nclose(pos.z, from.position.z, 1e-12));
    }
    if (t > 0.5 && pos.y <= FOOT_BEARING) {
      assert.ok(nclose(pos.x, to.position.x, 1e-12) && nclose(pos.z, to.position.z, 1e-12));
    }
  }
});

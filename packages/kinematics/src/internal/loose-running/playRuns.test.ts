import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieRig } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { readPose } from "../frame-moving/readPose";
import { playMovement } from "../leg-solving/playMovement";
import { playSteps } from "../leg-solving/playSteps";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { placeGround } from "../test/trial/placeGround";
import { spanOf } from "../test/trial/spanOf";
import { withTimed } from "../test/trial/withTimed";

test.each([[1, false], [-1, false], [1, true], [-1, true]] as const)(
  "a released root inherits its signed rolling angle once in direction %i moving %s",
  (sign, moving) => {
  const radius = 0.25;
  const second = 1.125;
  const during = spanOf(atMoment("begin"), atMoment("release"));
  const frame = onBody("rotor", "rim");
  const floor = onBody("ground", "floor");
  const open = { type: "open" } as const;
  const rig: IAutoMovieRig = {
    type: "rig", id: "rotor",
    materials: [{ id: "solid", friction: 0.8, restitution: 0, compliance: 0, damping: 0 }],
    links: [{
      id: "core",
      mass: { mass: 1, centre: TRIAL_ORIGIN.position, moments: { x: 0.025, y: 0.025, z: 0.025 }, products: TRIAL_ORIGIN.position },
      solids: [{ kind: "sphere", id: "outer", material: "solid", radius, transform: TRIAL_ORIGIN }],
    }],
    sites: [{
      id: "rim", material: "solid", surface: { type: "solid", solid: "outer" },
      on: { type: "link", id: "core", frame: TRIAL_ORIGIN }, rolls: { x: 1, y: 0, z: 0 },
    }],
  };
  const point = (z: number) => ({ x: 0, y: radius, z });
  withTimed({
    ...TRIAL_SETTING, id: "transfer", end: atMoment("end"),
    bodies: [placeGround(), placeBody("rotor", rig, { place: { ...TRIAL_ORIGIN, position: point(0) } })],
    statements: [
      momentAt("begin", 0), momentAt("release", second), momentAt("end", 1.375),
      { type: "relation", id: "touch", during, a: floor, b: frame, meet: "surfaces",
        hold: { turnX: open, turnY: open, turnZ: open } },
      { type: "path", id: "travel", during, pace: moving ? { type: "eased", passes: 0.5 } : { type: "eased" },
        course: { type: "points", frame, in: floor, attitude: { type: "free" },
          points: [{ place: point(0) }, { place: point(sign * radius) }] } },
    ],
  }, (timed) => {
    let simulations = 0;
    const passes = {
      ...timed.passes,
      simulateLoose: (...args: Parameters<typeof timed.passes.simulateLoose>) => {
        ++simulations;
        return timed.passes.simulateLoose(...args);
      },
    };
    const result = playSteps({ ...timed, passes }, {
      durations: [], limits: new Map(), wanted: [], counts: new Map(),
    }, null);
    assert.equal(result.type, "played");
    const { movement } = result;
    assert.equal(simulations, 1);
    assert.deepEqual(movement.slips, []);
    const corrections = movement.made!.rolled.layers.flatMap((layer) => layer.corrections);
    for (const side of ["right", "left", "right"] as const) {
      const pose = readPose({ passes, staging: timed.staging, pieces: movement.pieces, bodies: [1], second, side });
      assert.ok(pose.success);
      const { position, rotation } = pose.value.bodies.find(({ body }) => body === 1)!.root;
      near(position.z, sign * radius, TRIAL_SETTING.tolerance.distance, side);
      near(2 * AutoMovieGeometryMath.atan2(rotation.x, rotation.w), sign,
        AutoMovieGeometryMath.radians(TRIAL_SETTING.tolerance.angle), side);
      const expectedX = AutoMovieGeometryMath.sin(sign / 2);
      const expectedW = AutoMovieGeometryMath.cos(sign / 2);
      const dot = rotation.x * expectedX + rotation.w * expectedW;
      assert.ok(Math.abs(dot) >= AutoMovieGeometryMath.cos(AutoMovieGeometryMath.radians(TRIAL_SETTING.tolerance.angle) / 2));
    }
    assert.equal(simulations, 1);
    assert.equal(corrections.filter(({ interval }) => interval.end > second).length, 0);
    if (moving) {
      const sampleAt = (time: number, side: "left" | "right") => {
        const pose = readPose({ passes, staging: timed.staging, pieces: movement.pieces, bodies: [1], second: time, side });
        assert.ok(pose.success);
        const body = pose.value.bodies.find(({ body }) => body === 1)!;
        assert.ok(body.velocity);
        return { root: body.root, velocity: body.velocity };
      };
      const speed = sampleAt(second, "left").velocity.linear.z;
      assert.ok(sign * speed > radius / second);
      const dt = 0.125;
      for (const elapsed of [dt, 0, dt]) {
        const after = sampleAt(second + elapsed, "right");
        near(after.root.position.z, sign * radius + speed * elapsed, TRIAL_SETTING.tolerance.distance, "travel after release");
        near(after.velocity.linear.z, speed, TRIAL_SETTING.tolerance.distance / dt, "speed after release");
      }
      assert.equal(simulations, 1);
    }

    // A sample at a cut has no duration over which to take over the roll.
    const interval = { start: second, end: second };
    const sample = playMovement(timed, {
      ...movement,
      runs: movement.runs.map(({ members, run }) => ({
        members,
        run: { ...run, interval, pieces: run.pieces.map((piece) => ({ ...piece, interval })) },
      })),
    });
    assert.ok(sample.success);
    const continued = sample.value.made!.rolled.layers.flatMap((layer) => layer.corrections);
    assert.ok(continued.some((piece) => piece.interval.end > second && piece.attitude !== null));
    assert.equal(simulations, 1);
  });
  },
);

import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { nclose } from "@automovie/config";
import {
  AutoMovieEngineGravity,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type { IAutoMovieEntity, IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieMotionArcheryFlight } from "./AutoMovieMotionArcheryFlight";

/** Minimal rigid arrow entity for binding `AutoMovieMotionArcheryFlight.prepare`. */
const ARROW_ENTITY: IAutoMovieEntity<"root"> = {
  id: "arrow-1",
  profile: null,
  rig: {
    id: "arrow-rig",
    bones: [
      {
        bone: "root",
        parent: null,
        joint: { type: "fixed" },
        rest: {
          translation: { x: 0, y: 0, z: 0 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
          scale: { x: 1, y: 1, z: 1 },
        },
      },
    ],
  },
  bodies: [],
  sites: [],
  slots: [],
  effectors: [],
};

describe("AutoMovieMotionArcheryFlight", (): void => {
  test("flies along closed-form ballistic parabola with local +Y aligned to live velocity tangent and order-independent reads", (): void => {
    const origin: IAutoMovieVector3 = { x: 0, y: 1.5, z: 0 };
    const velocity: IAutoMovieVector3 = { x: 0, y: 8, z: 45 };
    const length: number = 0.8;
    const start: number = 2.0;
    const duration: number = 1.5;

    const prepared = AutoMovieMotionArcheryFlight.prepareTrajectory({
      origin,
      velocity,
      start,
      duration,
      length,
    });
    assert.equal(prepared.success, true);
    const flight = prepared.value!;
    assert.equal(flight.hit, null);
    assert.ok(nclose(flight.start, start, 1e-12));
    assert.ok(nclose(flight.end, start + duration, 1e-12));
    assert.deepEqual(flight.instants, [{ label: "release", time: start }]);

    const u0: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(velocity);
    const tip0: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(origin, u0, length);
    const g: IAutoMovieVector3 = AutoMovieEngineGravity.DOWN;

    const times: readonly number[] = [2.0, 2.25, 2.75, 3.25, 3.49];
    const forwardSamples = times.map((t: number) => flight.at(t));
    const reversedSamples = [...times].reverse().map((t: number) => flight.at(t)).reverse();

    for (let i: number = 0; i < times.length; ++i) {
      const t: number = times[i]!;
      const tau: number = t - start;
      const sample = forwardSamples[i]!;
      const rev = reversedSamples[i]!;
      assert.deepEqual(sample, rev, "shuffled/reverse reads return identical state");

      const expectedV: IAutoMovieVector3 = {
        x: velocity.x + g.x * tau,
        y: velocity.y + g.y * tau,
        z: velocity.z + g.z * tau,
      };
      const expectedU: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(expectedV);
      const shaftDir: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        sample.transform.rotation,
        { x: 0, y: 1, z: 0 },
      );
      assert.ok(
        AutoMovieEngineVector3.dot(shaftDir, expectedU) > 1 - 1e-9,
        `shaft +Y aligns with live velocity tangent at t=${t}`,
      );

      const actualTip: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(
        sample.transform.position,
        shaftDir,
        length,
      );
      const expectedTip: IAutoMovieVector3 = {
        x: tip0.x + velocity.x * tau + 0.5 * g.x * tau * tau,
        y: tip0.y + velocity.y * tau + 0.5 * g.y * tau * tau,
        z: tip0.z + velocity.z * tau + 0.5 * g.z * tau * tau,
      };
      assert.ok(
        AutoMovieEngineVector3.distance(actualTip, expectedTip) < 1e-9,
        `tip follows exact ballistic parabola at t=${t}`,
      );
    }
  });

  test("strikes a circular target disc, embeds at impact depth, and sticks at rest thereafter", (): void => {
    const origin: IAutoMovieVector3 = { x: 0, y: 1.5, z: 0 };
    const targetPoint: IAutoMovieVector3 = { x: 0, y: 1.5, z: 25 };
    const length: number = 0.8;
    const embed: number = AutoMovieMotionArcheryFlight.DEFAULT_EMBED;

    const aimed = AutoMovieMotionArcheryFlight.solveAim({
      origin,
      target: targetPoint,
      speed: 55,
    });
    assert.equal(aimed.success, true);
    const { velocity, time } = aimed.value!;

    // Place the arrow nock behind `origin` so the arrow tip starts at `origin`.
    const u0: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(velocity);
    const nockOrigin: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(
      origin,
      u0,
      -length,
    );

    const planResult = AutoMovieMotionArcheryFlight.prepare({
      entity: ARROW_ENTITY,
      motion: {
        origin: nockOrigin,
        velocity,
        start: 1.0,
        duration: 2.0,
        length,
        embed,
        floor: 0,
        targets: [
          {
            kind: "plane",
            id: "bull",
            point: targetPoint,
            normal: { x: 0, y: 0, z: -1 },
            radius: 0.6,
          },
        ],
      },
    });
    assert.equal(planResult.success, true);
    const plan = planResult.value!;
    assert.ok(plan.hit !== null, "arrow strikes the target disc");
    assert.equal(plan.hit.id, "bull");
    assert.ok(nclose(plan.hit.elapsed, time, 1e-6), "impact time matches ballistic solve");
    assert.ok(
      AutoMovieEngineVector3.distance(plan.hit.point, targetPoint) < 1e-6,
      "tip strikes bullseye centre",
    );
    assert.deepEqual(
      plan.instants.map((instant) => instant.name),
      ["release", "impact"],
    );

    const stuckAtImpact = plan.rate(plan.hit.time)!;
    const stuckLater = plan.rate(plan.hit.time + 3.0)!;
    assert.deepEqual(stuckAtImpact.velocity, { x: 0, y: 0, z: 0 });
    assert.deepEqual(stuckAtImpact.angularVelocity, { x: 0, y: 0, z: 0 });
    assert.deepEqual(stuckLater.transform, stuckAtImpact.transform);

    const stuckAxis: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      stuckAtImpact.transform.rotation,
      { x: 0, y: 1, z: 0 },
    );
    const stuckTip: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(
      stuckAtImpact.transform.position,
      stuckAxis,
      length,
    );
    const penetration: number = AutoMovieEngineVector3.dot(
      AutoMovieEngineVector3.subtract(stuckTip, plan.hit.point),
      AutoMovieEngineVector3.normalize(plan.hit.velocity),
    );
    assert.ok(nclose(penetration, embed, 1e-9), "arrow tip embeds by exact embed depth");
  });

  test("misses a small disc and sticks into the ground floor, and supports moving-mount aim solve", (): void => {
    const missed = AutoMovieMotionArcheryFlight.prepareTrajectory({
      origin: { x: 0, y: 1.5, z: 0 },
      velocity: { x: 0, y: 0, z: 20 },
      start: 0,
      duration: 2.0,
      length: 0.78,
      floor: 0,
      targets: [
        {
          kind: "plane",
          id: "high-disc",
          point: { x: 0, y: 4.0, z: 10 },
          normal: { x: 0, y: 0, z: -1 },
          radius: 0.3,
        },
      ],
    });
    assert.equal(missed.success, true);
    assert.equal(missed.value!.hit?.id, "ground");
    assert.ok(nclose(missed.value!.hit!.point.y, 0, 1e-9));

    // Moving horse/chariot aiming solve: carrier moving at +6 m/s along +Z, shooting oblique target.
    const carrierVelocity: IAutoMovieVector3 = { x: 0, y: 0, z: 6 };
    const releaseTip: IAutoMovieVector3 = { x: 0, y: 2.0, z: 0 };
    const target: IAutoMovieVector3 = { x: 18, y: 1.6, z: 12 };
    const mountAim = AutoMovieMotionArcheryFlight.solveAim({
      origin: releaseTip,
      target,
      speed: 48,
      carrierVelocity,
    });
    assert.equal(mountAim.success, true);
    const { velocity, time } = mountAim.value!;
    const relativeSpeed: number = AutoMovieEngineVector3.length(
      AutoMovieEngineVector3.subtract(velocity, carrierVelocity),
    );
    assert.ok(nclose(relativeSpeed, 48, 1e-4), "bow-relative launch speed matches 48 m/s");
    const g = AutoMovieEngineGravity.DOWN;
    const landed: IAutoMovieVector3 = {
      x: releaseTip.x + velocity.x * time + 0.5 * g.x * time * time,
      y: releaseTip.y + velocity.y * time + 0.5 * g.y * time * time,
      z: releaseTip.z + velocity.z * time + 0.5 * g.z * time * time,
    };
    assert.ok(
      AutoMovieEngineVector3.distance(landed, target) < 1e-4,
      "solved moving-mount arrow hits stationary target",
    );
  });

  test("hits a spherical target and refuses invalid speed, span, length, embed and targets", (): void => {
    const sphereHit = AutoMovieMotionArcheryFlight.prepareTrajectory({
      origin: { x: 0, y: 1.5, z: 0 },
      velocity: { x: 0, y: 1.2, z: 40 },
      start: 0,
      duration: 1.0,
      length: 0.75,
      targets: [
        { kind: "sphere", id: "bale", center: { x: 0, y: 1.5, z: 10 }, radius: 0.5 },
      ],
    });
    assert.equal(sphereHit.success, true);
    assert.equal(sphereHit.value!.hit?.id, "bale");

    const badSpeed = AutoMovieMotionArcheryFlight.prepareTrajectory({
      origin: { x: 0, y: 1.5, z: 0 },
      velocity: { x: 0, y: 0, z: 0 },
      start: 0,
      duration: 1,
    });
    assert.equal(badSpeed.success, false);
    assert.equal(badSpeed.errors[0]?.cause, "speed");

    const badDuration = AutoMovieMotionArcheryFlight.prepareTrajectory({
      origin: { x: 0, y: 1.5, z: 0 },
      velocity: { x: 0, y: 0, z: 40 },
      start: 0,
      duration: 0,
    });
    assert.equal(badDuration.success, false);
    assert.equal(badDuration.errors[0]?.cause, "span");

    const badEmbed = AutoMovieMotionArcheryFlight.prepareTrajectory({
      origin: { x: 0, y: 1.5, z: 0 },
      velocity: { x: 0, y: 0, z: 40 },
      start: 0,
      duration: 1,
      length: 0.5,
      embed: 0.6,
    });
    assert.equal(badEmbed.success, false);
    assert.equal(badEmbed.errors[0]?.cause, "embed");

    const badTarget = AutoMovieMotionArcheryFlight.prepareTrajectory({
      origin: { x: 0, y: 1.5, z: 0 },
      velocity: { x: 0, y: 0, z: 40 },
      start: 0,
      duration: 1,
      targets: [{ kind: "plane", id: "bad", point: { x: 0, y: 0, z: 5 }, normal: { x: 0, y: 0, z: 0 } }],
    });
    assert.equal(badTarget.success, false);
    assert.equal(badTarget.errors[0]?.cause, "target");

    const outOfRange = AutoMovieMotionArcheryFlight.solveAim({
      origin: { x: 0, y: 1, z: 0 },
      target: { x: 0, y: 1, z: 500 },
      speed: 20,
    });
    assert.equal(outOfRange.success, false);
    assert.equal(outOfRange.errors[0]?.cause, "target");
  });
});

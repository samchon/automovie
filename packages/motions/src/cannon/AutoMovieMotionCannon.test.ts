import assert from "node:assert/strict";
import { describe, test } from "vitest";
import {
  AutoMovieArchetypeCannon,
  AutoMovieArchetypeStageRoundProp,
} from "@automovie/archetypes";
import { nclose } from "@automovie/config";
import {
  AutoMovieEngineEntity,
  AutoMovieEngineGravity,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieEntity,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionCannon } from "./AutoMovieMotionCannon";
import { requireArchetypeFixture } from "../internal/test/requireArchetypeFixture";

const IDENTITY_PLACEMENT: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};

const POUND: number = 0.45359237;
const FOOT: number = 0.3048;

describe("AutoMovieMotionCannon.recoil", () => {
  test("reuses fieldGun braked recoil, holds laid elevation, and rolls wheels forward on run-up", () => {
    const gun = requireArchetypeFixture(
      AutoMovieArchetypeCannon.create({ kind: "fieldGun" }, 7),
    );
    const entity = AutoMovieEngineEntity.fromModel(gun);
    const run: number = gun.dimensions.recoil!;
    const speed: number = (6.1 * POUND * 1439 * FOOT) / gun.dimensions.mass!;
    const recoilDuration: number = (2 * run) / speed;
    const fireTime: number = 2;
    const recoilEnd: number = fireTime + recoilDuration;
    const runUpStart: number = recoilEnd + 0.5;
    const runUpEnd: number = runUpStart + 2.5;
    const wheelDiameter: number = gun.dimensions.wheelDiameter!;
    const expectedWheelRoll: number =
      (run / (Math.PI * wheelDiameter)) * 360;

    const prepared = AutoMovieMotionCannon.recoil({
      entity,
      placement: IDENTITY_PLACEMENT,
      recoil: AutoMovieArchetypeCannon.recoil(gun, fireTime),
      elevation: { link: "elevation", angle: 4 },
      runUp: {
        start: runUpStart,
        end: runUpEnd,
        wheels: {
          left: "leftSpin",
          right: "rightSpin",
          diameter: wheelDiameter,
        },
      },
    });
    assert.equal(prepared.success, true);
    const plan = prepared.value;

    assert.ok(nclose(plan.start, fireTime, 1e-12));
    assert.ok(nclose(plan.recoilEnd, recoilEnd, 1e-9));
    assert.ok(nclose(plan.recoilTravel, run, 1e-12));
    assert.equal(plan.runUpEnd, runUpEnd);
    assert.ok(nclose(plan.end, runUpEnd, 1e-12));
    assert.deepStrictEqual(
      plan.instants.map((instant) => instant.name),
      ["fire", "recoilEnd", "runUpStart", "inBattery"],
    );

    // Before fire: held at battery with laid elevation.
    assert.ok(nclose(plan.pose(1).travels.recoil ?? 0, 0, 1e-12));
    assert.ok(nclose(plan.pose(1).travels.elevation ?? 0, 4, 1e-12));

    // At recoil end and during dwell before run-up: resting at full recoil.
    assert.ok(nclose(plan.pose(recoilEnd).travels.recoil ?? 0, run, 1e-9));
    assert.ok(
      nclose(plan.pose(recoilEnd + 0.25).travels.recoil ?? 0, run, 1e-9),
    );
    assert.ok(nclose(plan.pose(recoilEnd).travels.leftSpin ?? 0, 0, 1e-9));

    // Monotonic recoil backward and monotonic run-up forward.
    for (let k: number = 1; k <= 20; ++k) {
      const a: number = fireTime + (recoilDuration * (k - 1)) / 20;
      const b: number = fireTime + (recoilDuration * k) / 20;
      assert.ok(
        (plan.pose(b).travels.recoil ?? 0) >=
          (plan.pose(a).travels.recoil ?? 0) - 1e-12,
      );
    }
    for (let k: number = 1; k <= 20; ++k) {
      const a: number = runUpStart + ((runUpEnd - runUpStart) * (k - 1)) / 20;
      const b: number = runUpStart + ((runUpEnd - runUpStart) * k) / 20;
      assert.ok(
        (plan.pose(b).travels.recoil ?? 0) <=
          (plan.pose(a).travels.recoil ?? 0) + 1e-12,
      );
    }

    // Back in battery at runUpEnd with wheels rolled forward by the arc length.
    const battery = plan.pose(runUpEnd);
    assert.ok(nclose(battery.travels.recoil ?? 0, 0, 1e-9));
    assert.ok(nclose(battery.travels.elevation ?? 0, 4, 1e-9));
    assert.ok(nclose(battery.travels.leftSpin ?? 0, expectedWheelRoll, 1e-9));
    assert.ok(nclose(battery.travels.rightSpin ?? 0, expectedWheelRoll, 1e-9));

    // Order-independent sampling.
    const samples: readonly number[] = [
      runUpEnd + 1,
      fireTime + 0.2,
      runUpStart + 1.1,
      recoilEnd,
      fireTime,
      runUpStart + 1.1,
    ];
    const firstPass: number[] = samples.map(
      (t: number): number => plan.pose(t).travels.recoil ?? 0,
    );
    const reversePass: number[] = [...samples]
      .reverse()
      .map((t: number): number => plan.pose(t).travels.recoil ?? 0)
      .reverse();
    assert.deepStrictEqual(firstPass, reversePass);
  });

  test("refuses run-up before recoil ends, non-advancing run-up, and nonpositive wheel diameter", () => {
    const gun = requireArchetypeFixture(
      AutoMovieArchetypeCannon.create({ kind: "fieldGun" }, 3),
    );
    const entity = AutoMovieEngineEntity.fromModel(gun);
    const track = AutoMovieArchetypeCannon.recoil(gun, 1);

    const early = AutoMovieMotionCannon.recoil({
      entity,
      placement: IDENTITY_PLACEMENT,
      recoil: track,
      runUp: { start: 1.05, end: 3 },
    });
    assert.equal(early.success, false);
    assert.equal(early.errors[0]?.axis, "runUp.start");

    const reversed = AutoMovieMotionCannon.recoil({
      entity,
      placement: IDENTITY_PLACEMENT,
      recoil: track,
      runUp: { start: 5, end: 5 },
    });
    assert.equal(reversed.success, false);
    assert.equal(reversed.errors[0]?.axis, "runUp.end");

    const badWheel = AutoMovieMotionCannon.recoil({
      entity,
      placement: IDENTITY_PLACEMENT,
      recoil: track,
      runUp: {
        start: 5,
        end: 7,
        wheels: { left: "leftSpin", right: "rightSpin", diameter: 0 },
      },
    });
    assert.equal(badWheel.success, false);
    assert.equal(badWheel.errors[0]?.axis, "runUp.wheels.diameter");
  });
});

describe("AutoMovieMotionCannon.shot", () => {
  function sixPounderEntity(): IAutoMovieEntity<string> {
    const model = requireArchetypeFixture(
      AutoMovieArchetypeStageRoundProp.create({ model: "sixPounder" }),
    );
    return AutoMovieEngineEntity.fromModel(model);
  }

  test("launches from fieldGun muzzle and bounces across level ground with exact parabolas", () => {
    const gun = requireArchetypeFixture(
      AutoMovieArchetypeCannon.create({ kind: "fieldGun" }, 3),
    );
    const launch = requireArchetypeFixture(
      AutoMovieArchetypeCannon.launch(gun, { elevation: 0 }),
    );
    const ball = sixPounderEntity();
    const start: number = 2;
    const restitution: number = 0.55;

    const prepared = AutoMovieMotionCannon.shot({
      entity: ball,
      placement: IDENTITY_PLACEMENT,
      launch,
      start,
      duration: 2.5,
      ground: { height: 0, restitution },
    });
    assert.equal(prepared.success, true);
    const plan = prepared.value;

    assert.equal(plan.start, start);
    assert.equal(plan.end, start + 2.5);
    assert.ok(plan.bounces.length >= 2, `expected multiple bounces, got ${plan.bounces.length}`);
    assert.equal(plan.instants[0]?.name, "launch");
    assert.equal(plan.instants[0]?.time, start);
    assert.equal(plan.instants[1]?.name, "bounce1");
    assert.equal(plan.instants[1]?.time, plan.bounces[0]!.time);

    // At launch: sphere bottom sits at muzzle.y - radius, moving at 1439 ft/s along +Z.
    const radius: number = launch.calibre / 2;
    const atLaunch = plan.rate(start);
    assert.ok(atLaunch !== null);
    assert.ok(
      nclose(atLaunch.transform.position.y, launch.origin.y - radius, 1e-6),
    );
    assert.ok(nclose(atLaunch.velocity.z, 1439 * FOOT, 1e-6));
    assert.ok(nclose(atLaunch.acceleration.y, -AutoMovieEngineGravity.STANDARD, 1e-9));

    // Exact free-fall parabola before first bounce.
    const firstBounce: number = plan.bounces[0]!.time;
    const mid: number = (start + firstBounce) / 2;
    const dt: number = mid - start;
    const expectedY: number =
      launch.origin.y -
      radius -
      0.5 * AutoMovieEngineGravity.STANDARD * dt * dt;
    assert.ok(nclose(plan.root!(mid).position.y, expectedY, 1e-6));

    // At every bounce: bottom of sphere touches ground.height === 0 (never sinks).
    for (const bounce of plan.bounces) {
      assert.ok(
        nclose(bounce.position.y, 0, 1e-5),
        `bounce ${bounce.index} root y=${bounce.position.y}`,
      );
      assert.ok(
        bounce.velocity.y >= 0,
        `bounce ${bounce.index} rebounds upward`,
      );
    }

    // First bounce outgoing vertical speed equals restitution * incoming vertical speed.
    const impactSpeedY: number =
      AutoMovieEngineGravity.STANDARD * (firstBounce - start);
    assert.ok(
      nclose(plan.bounces[0]!.velocity.y, restitution * impactSpeedY, 1e-4),
    );

    // Holds boundary poses at rest outside [start, end].
    const before = plan.rate(start - 1);
    assert.ok(before !== null);
    assert.deepStrictEqual(before.velocity, { x: 0, y: 0, z: 0 });
    assert.deepStrictEqual(before.acceleration, { x: 0, y: 0, z: 0 });

    // Order-independent direct-time evaluation.
    const queryTimes: readonly number[] = [
      start + 2.1,
      start + 0.1,
      firstBounce,
      start + 1.2,
      start,
      start + 1.2,
    ];
    const forward: IAutoMovieVector3[] = queryTimes.map(
      (t: number): IAutoMovieVector3 => plan.root!(t).position,
    );
    const reversed: IAutoMovieVector3[] = [...queryTimes]
      .reverse()
      .map((t: number): IAutoMovieVector3 => plan.root!(t).position)
      .reverse();
    assert.deepStrictEqual(forward, reversed);
  });

  test("transforms muzzle launch by cannon placement and couples ground friction into spin", () => {
    const gun = requireArchetypeFixture(
      AutoMovieArchetypeCannon.create({ kind: "fieldGun" }, 1),
    );
    const launch = requireArchetypeFixture(
      AutoMovieArchetypeCannon.launch(gun, { elevation: 2 }),
    );
    const ball = sixPounderEntity();
    const placement: IAutoMovieRigidTransform = {
      position: { x: 4, y: 0, z: -3 },
      rotation: AutoMovieEngineQuaternion.prepareAxisAngle(
        { x: 0, y: 1, z: 0 },
      )(90),
    };

    const prepared = AutoMovieMotionCannon.shot({
      entity: ball,
      placement,
      launch,
      start: 0,
      duration: 2.5,
      ground: { height: 0, restitution: 0.5, friction: 0.35 },
      muzzleSpeed: 40,
    });
    assert.equal(prepared.success, true);
    const plan = prepared.value;

    // 90 deg about +Y rotates local +Z onto world +X.
    assert.ok(plan.launch.direction.x > 0.99);
    assert.ok(Math.abs(plan.launch.direction.z) < 1e-6);
    assert.ok(plan.bounces.length >= 1);

    // Friction slows horizontal travel and induces forward rolling spin after bounce 1.
    const firstBounce: number = plan.bounces[0]!.time;
    const beforeVx: number = plan.rate(firstBounce - 1e-4)!.velocity.x;
    const afterState = plan.rate(firstBounce + 1e-4)!;
    assert.ok(afterState.velocity.x < beforeVx);
    assert.ok(AutoMovieEngineVector3.length(afterState.angularVelocity) > 0);
  });

  test("refuses invalid duration, speed, calibre, restitution, friction, gravity, and underground muzzle", () => {
    const gun = requireArchetypeFixture(
      AutoMovieArchetypeCannon.create({ kind: "fieldGun" }, 1),
    );
    const launch = requireArchetypeFixture(AutoMovieArchetypeCannon.launch(gun));
    const ball = sixPounderEntity();

    const cases: ReadonlyArray<{
      label: string;
      axis: string;
      props: AutoMovieMotionCannon.IShotProps<string>;
    }> = [
      {
        label: "nonpositive duration",
        axis: "duration",
        props: {
          entity: ball,
          placement: IDENTITY_PLACEMENT,
          launch,
          start: 0,
          duration: 0,
          ground: { restitution: 0.5 },
        },
      },
      {
        label: "nonpositive muzzleSpeed",
        axis: "muzzleSpeed",
        props: {
          entity: ball,
          placement: IDENTITY_PLACEMENT,
          launch,
          start: 0,
          duration: 1,
          ground: { restitution: 0.5 },
          muzzleSpeed: -5,
        },
      },
      {
        label: "nonpositive calibre",
        axis: "launch.calibre",
        props: {
          entity: ball,
          placement: IDENTITY_PLACEMENT,
          launch: { ...launch, calibre: 0 },
          start: 0,
          duration: 1,
          ground: { restitution: 0.5 },
        },
      },
      {
        label: "zero direction",
        axis: "launch.direction",
        props: {
          entity: ball,
          placement: IDENTITY_PLACEMENT,
          launch: { ...launch, direction: { x: 0, y: 0, z: 0 } },
          start: 0,
          duration: 1,
          ground: { restitution: 0.5 },
        },
      },
      {
        label: "restitution above 1",
        axis: "ground.restitution",
        props: {
          entity: ball,
          placement: IDENTITY_PLACEMENT,
          launch,
          start: 0,
          duration: 1,
          ground: { restitution: 1.2 },
        },
      },
      {
        label: "negative friction",
        axis: "ground.friction",
        props: {
          entity: ball,
          placement: IDENTITY_PLACEMENT,
          launch,
          start: 0,
          duration: 1,
          ground: { restitution: 0.5, friction: -0.1 },
        },
      },
      {
        label: "upward gravity",
        axis: "gravity",
        props: {
          entity: ball,
          placement: IDENTITY_PLACEMENT,
          launch,
          start: 0,
          duration: 1,
          ground: { restitution: 0.5 },
          gravity: { x: 0, y: 9.8, z: 0 },
        },
      },
      {
        label: "underground muzzle",
        axis: "ground.height",
        props: {
          entity: ball,
          placement: IDENTITY_PLACEMENT,
          launch,
          start: 0,
          duration: 1,
          ground: { height: 5, restitution: 0.5 },
        },
      },
    ];

    for (const item of cases) {
      const result = AutoMovieMotionCannon.shot(item.props);
      assert.equal(result.success, false, item.label);
      assert.equal(result.errors[0]?.axis, item.axis, item.label);
    }
  });
});

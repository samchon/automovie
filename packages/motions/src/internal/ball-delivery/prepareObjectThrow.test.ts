import { nclose } from "@automovie/config";
import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanThrowObjectForm,
  IAutoMovieMotionHumanThrowObjectParams,
  IAutoMovieMotionPropLaunch,
  IAutoMovieMotionTarget,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanThrowing,
} from "../../index";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { readMotionFinding } from "../test/motions/readMotionFinding";
import { requireMotionValue } from "../test/motions/requireMotionValue";
import { testAffordance } from "../test/motions/testAffordance";

const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

function makeCapsuleProp(
  subject: string,
  radius: number,
  halfLength: number,
  mass: number,
  held?: IAutoMovieMotionHumanProp.IHeld,
): IAutoMovieMotionHumanProp {
  return {
    subject,
    frame: { position: { x: -0.2, y: 0.9, z: 0.1 }, rotation: IDENTITY },
    points: {},
    ...(held === undefined ? {} : { held }),
    affordances: [
      testAffordance("grip", "handle", { x: 0, y: 0, z: 0 }, undefined, {
        grip: "power",
        aperture: 2 * radius,
      }),
    ],
    shapes: [
      {
        id: subject,
        kind: "capsule",
        material: "metal",
        transform: { position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY },
        radius,
        halfLength,
      },
    ],
    body: { mass, centerOfMass: null, restitution: 0.2 },
  };
}

function makeSphereProp(
  subject: string,
  radius: number,
  mass: number,
): IAutoMovieMotionHumanProp {
  return {
    subject,
    frame: { position: { x: -0.2, y: 0.9, z: 0.1 }, rotation: IDENTITY },
    points: {},
    shapes: [
      {
        id: subject,
        kind: "sphere",
        material: "stone",
        transform: { position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY },
        radius,
      },
    ],
    body: { mass, centerOfMass: null, restitution: 0.25 },
  };
}

function makeSlingProp(
  subject: string,
  held?: IAutoMovieMotionHumanProp.IHeld,
): IAutoMovieMotionHumanProp {
  return {
    subject,
    frame: { position: { x: -0.2, y: 0.9, z: 0.1 }, rotation: IDENTITY },
    points: {
      pouch: {
        point: { x: 0, y: -0.55, z: 0 },
        normal: { x: 0, y: -1, z: 0 },
      },
    },
    ...(held === undefined ? {} : { held }),
    affordances: [
      testAffordance("grip", "handle", { x: 0, y: 0, z: 0 }, undefined, {
        grip: "power",
        aperture: 0.03,
      }),
    ],
    shapes: [
      {
        id: "pouch",
        kind: "box",
        material: "fabric",
        transform: { position: { x: 0, y: -0.55, z: 0 }, rotation: IDENTITY },
        halfExtents: { x: 0.03, y: 0.01, z: 0.05 },
      },
    ],
    body: { mass: 0.08, centerOfMass: null, restitution: 0.1 },
  };
}

describe("prepareObjectThrow (#4955 weapon throws, attitudes, styles, and implements)", () => {
  test("launches all six throwing weapon types with correct flight attitude and custody", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const targetPoint: IAutoMovieVector3 = { x: 0, y: 1.2, z: 6 };
    const target: IAutoMovieMotionTarget = {
      kind: "point",
      frame: "world",
      at: targetPoint,
    };
    const carried = {
      right: { position: { x: 0, y: 0, z: 0.04 }, rotation: IDENTITY },
    };

    // 1. Javelin & 2. Spear: velocity-aligned flight attitude
    for (const [name, halfLength, mass, angle] of [
      ["javelin", 1.1, 0.8, 32],
      ["spear", 0.9, 1.2, 28],
    ] as const) {
      const prop = makeCapsuleProp(name, 0.014, halfLength, mass);
      const params: IAutoMovieMotionHumanThrowObjectParams = {
        target,
        prop: name,
        angle,
        attitude: { kind: "velocity" },
      };
      const plan: IAutoMovieMotionHumanPrepared = requireMotionValue(
        AutoMovieMotionHumanThrowing.throwObject(
          motionActionContext(
            body,
            params,
            { seed: `throw-${name}`, holds: { right: name }, carried, props: [prop] },
          ),
        ),
      );
      assert.equal(plan.launches.length, 1, `${name} publishes one launch`);
      const launch: IAutoMovieMotionPropLaunch = plan.launches[0]!;
      assert.equal(launch.prop, name);
      assert.deepStrictEqual(launch.attitude, { kind: "velocity" });
      assert.equal(launch.sphere, undefined);
      assert.ok(launch.velocity.z > 0, `${name} flies toward target`);
    }

    // 3. Knife: whole half-turn spin (`kind: "turns"`) over flight to target
    const knife = makeCapsuleProp("knife", 0.012, 0.12, 0.25);
    const knifePlan = requireMotionValue(
      AutoMovieMotionHumanThrowing.throwObject(
        motionActionContext(
          body,
          { target, prop: "knife", attitude: { kind: "turns" } },
          { seed: "throw-knife", holds: { right: "knife" }, carried, props: [knife] },
        ),
      ),
    );
    const knifeLaunch: IAutoMovieMotionPropLaunch = knifePlan.launches[0]!;
    assert.equal(knifeLaunch.attitude?.kind, "spin");
    if (knifeLaunch.attitude?.kind === "spin") {
      assert.ok(
        nclose(AutoMovieEngineVector3.length(knifeLaunch.attitude.axis), 1, 1e-6),
        "spin axis is unit length",
      );
      const flightTime: number =
        Math.hypot(
          targetPoint.x - knifeLaunch.point.x,
          targetPoint.z - knifeLaunch.point.z,
        ) / Math.hypot(knifeLaunch.velocity.x, knifeLaunch.velocity.z);
      const halfTurns: number = (knifeLaunch.attitude.rate * flightTime) / 180;
      assert.ok(
        halfTurns >= 1 - 1e-6 && Math.abs(halfTurns - Math.round(halfTurns)) < 1e-3,
        `knife completes whole half-turns (${halfTurns})`,
      );
    }

    // 4. Grenade & 5. Stone: overarm spherical deliveries
    for (const [name, radius, mass] of [
      ["grenade", 0.035, 0.4],
      ["stone", 0.03, 0.2],
    ] as const) {
      const prop = makeSphereProp(name, radius, mass);
      const params: IAutoMovieMotionHumanThrowObjectParams = {
        target,
        prop: name,
        style: "overarm",
      };
      const plan: IAutoMovieMotionHumanPrepared = requireMotionValue(
        AutoMovieMotionHumanThrowing.throwObject(
          motionActionContext(
            body,
            params,
            { seed: `throw-${name}`, holds: { right: name }, carried, props: [prop] },
          ),
        ),
      );
      assert.equal(plan.launches.length, 1);
      assert.equal(plan.launches[0]!.prop, name);
      assert.ok(plan.launches[0]!.sphere !== undefined);
    }

    // 6. Sling: implement stays held while stone launches from pouch working point
    const sling = makeSlingProp("sling");
    const stone = makeSphereProp("slungStone", 0.025, 0.12);
    const slingPlan = requireMotionValue(
      AutoMovieMotionHumanThrowing.throwObject(
        motionActionContext(
          body,
          {
            target,
            prop: "slungStone",
            style: "overarm",
            implement: { prop: "sling", point: "pouch" },
          },
          {
            seed: "throw-sling",
            holds: { right: "sling" },
            carried,
            props: [sling, stone],
          },
        ),
      ),
    );
    assert.deepStrictEqual(
      slingPlan.launches.map(({ prop }) => prop),
      ["slungStone"],
      "sling launches only the stone, not itself",
    );
    assert.equal(
      slingPlan.launches[0]!.time,
      slingPlan.events.find(({ name }) => name === "release")!.time,
    );
    assert.ok(
      slingPlan.launches[0]!.velocity.z > 0,
      "slung stone flies toward target",
    );
  });

  test("supports all nine documented delivery styles and deterministic playback in full performance", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const stone = makeSphereProp("stone", 0.03, 0.25);
    const carried = {
      right: { position: { x: 0, y: 0, z: 0.04 }, rotation: IDENTITY },
    };
    const styles: readonly [IAutoMovieMotionHumanThrowObjectForm.Style, IAutoMovieVector3][] = [
      ["overarm", { x: 0, y: 1.0, z: 5 }],
      ["underarm", { x: 0, y: 1.0, z: 4 }],
      ["toss", { x: 0, y: 1.0, z: 3 }],
      ["rugby", { x: 0, y: 1.0, z: 5 }],
      ["gridironPass", { x: 0, y: 1.2, z: 6 }],
      ["gridironSnap", { x: 0, y: 0.8, z: 3 }],
      ["windmill", { x: 0, y: 0.2, z: 5 }],
      ["cricket", { x: 0, y: 0.0, z: 6 }],
      ["bowling", { x: 0, y: 0.0, z: 6 }],
    ];
    for (const [style, at] of styles) {
      const plan = requireMotionValue(
        AutoMovieMotionHumanThrowing.throwObject(
          motionActionContext(
            body,
            { target: { kind: "point", frame: "world", at }, prop: "stone", style },
            { seed: `style-${style}`, holds: { right: "stone" }, carried, props: [stone] },
          ),
        ),
      );
      assert.equal(plan.launches.length, 1, `${style} publishes launch`);
      assert.equal(plan.decisive, "release", `${style} decisive instant`);
    }

    // Full performance flight verification + forward/reverse/shuffled determinism
    const javelin = makeCapsuleProp("javelin", 0.014, 1.0, 0.8, {
      subject: "a",
      side: "right",
      site: "grip",
    });
    const perf = new AutoMovieMotionHumanPerformance({
      seed: "throw-perf",
      performers: [
        {
          subject: "a",
          body,
          at: { x: 0, y: 0, z: 0 },
          yaw: 0,
          proficiency: { type: "level", level: "trained" },
        },
      ],
      props: [javelin],
      composition: AutoMovieMotionHumanChain.subject("a").play({
        name: "throwObject",
        template: AutoMovieMotionHumanThrowing.throwObject,
        params: {
          prop: "javelin",
          target: { kind: "point", frame: "world", at: { x: 0, y: 1.2, z: 6 } },
          angle: 30,
          attitude: { kind: "velocity" },
        },
      }).node,
    });
    assert.deepEqual(perf.errors, []);
    const readPose = perf.pose("a");
    const readProp = perf.prop("javelin");
    const releaseTime = perf
      .segments("a")[0]!
      .motion.events.find(({ name }) => name === "release")!.time;
    const sampleTimes: readonly number[] = [0, releaseTime * 0.5, releaseTime, releaseTime + 0.25, perf.end];
    const forwardPoses = sampleTimes.map((t) => readPose(t));
    const forwardProps = sampleTimes.map((t) => readProp(t));
    for (const i of [4, 2, 0, 3, 1]) {
      assert.deepStrictEqual(readPose(sampleTimes[i]!), forwardPoses[i]);
      assert.deepStrictEqual(readProp(sampleTimes[i]!), forwardProps[i]);
    }
    // After release, javelin advances forward along +Z and tilts along its velocity
    const midFlight = readProp(releaseTime + 0.25);
    assert.ok(midFlight.position.z > readProp(releaseTime).position.z);
    assert.ok(
      AutoMovieEngineQuaternion.angle(midFlight.rotation, readProp(releaseTime).rotation) >= 0,
    );

    // Full performance sling throw: sling remains held while stone launches cleanly
    const heldSling = makeSlingProp("sling", {
      subject: "a",
      side: "right",
      site: "grip",
    });
    const slungStone = makeSphereProp("slungStone", 0.025, 0.12);
    const slingPerf = new AutoMovieMotionHumanPerformance({
      seed: "throw-sling-perf",
      performers: [
        {
          subject: "a",
          body,
          at: { x: 0, y: 0, z: 0 },
          yaw: 0,
          proficiency: { type: "level", level: "trained" },
        },
      ],
      props: [heldSling, slungStone],
      composition: AutoMovieMotionHumanChain.subject("a").play({
        name: "throwObject",
        template: AutoMovieMotionHumanThrowing.throwObject,
        params: {
          prop: "slungStone",
          implement: { prop: "sling", point: "pouch" },
          target: { kind: "point", frame: "world", at: { x: 0, y: 1.2, z: 6 } },
          style: "overarm",
        },
      }).node,
    });
    assert.deepEqual(slingPerf.errors, []);
    const slingRelease = slingPerf
      .segments("a")[0]!
      .motion.events.find(({ name }) => name === "release")!.time;
    const readSlung = slingPerf.prop("slungStone");
    assert.ok(
      readSlung(slingRelease + 0.25).position.z > readSlung(slingRelease).position.z,
      "slung stone advances along +Z after release in full performance",
    );
  });

  test("refuses invalid implement working point, self-launched implement, and invalid spin axis", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const sling = makeSlingProp("sling");
    const stone = makeSphereProp("stone", 0.025, 0.12);
    const carried = {
      right: { position: { x: 0, y: 0, z: 0.04 }, rotation: IDENTITY },
    };
    const target: IAutoMovieMotionTarget = {
      kind: "point",
      frame: "world",
      at: { x: 0, y: 1.2, z: 5 },
    };

    const badPoint = AutoMovieMotionHumanThrowing.throwObject(
      motionActionContext(
        body,
        { target, prop: "stone", implement: { prop: "sling", point: "nope" } },
        { holds: { right: "sling" }, carried, props: [sling, stone] },
      ),
    );
    assert.equal(readMotionFinding(badPoint).axis, "implement");

    const selfLaunch = AutoMovieMotionHumanThrowing.throwObject(
      motionActionContext(
        body,
        { target, prop: "sling", implement: { prop: "sling", point: "pouch" } },
        { holds: { right: "sling" }, carried, props: [sling, stone] },
      ),
    );
    assert.equal(readMotionFinding(selfLaunch).axis, "prop");

    const zeroAxis = AutoMovieMotionHumanThrowing.throwObject(
      motionActionContext(
        body,
        {
          target,
          prop: "stone",
          attitude: { kind: "spin", axis: { x: 0, y: 0, z: 0 }, rate: 180 },
        },
        { holds: { right: "stone" }, carried, props: [stone] },
      ),
    );
    assert.equal(readMotionFinding(zeroAxis).axis, "attitude");
  });
});

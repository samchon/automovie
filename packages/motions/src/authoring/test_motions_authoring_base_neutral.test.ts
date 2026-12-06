import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanPose,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import assert from "node:assert/strict";

import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";
import { ZERO } from "../internal/reference-frames/ZERO";
import { IDENTITY } from "../internal/reference-frames/IDENTITY";


/**
 * Exercises prepared base transitions with grounded, airborne, hanging, and
 * immersed entries through the public authoring and posture readers.
 *
 * Scenarios:
 *
 * 1. The nominal rise takes 2 s with seat release at 36%, and tempo scales
 *    the duration while preserving that share.
 * 2. Crawl descent bears on both lower legs before the named palm landing, then
 *    holds the lower posture. Prone descent and a collapsed phase are refused.
 * 3. A supported back slide follows Coulomb deceleration through its stop.
 *    A vertical tumble needs an exterior pivot on the declared surface.
 * 4. Free coast preserves all three velocity components with reverse reads.
 * 5. A one-hand fixed hinge reaches bottom at one and three quarter periods,
 *    keeps the displayed palm at the hinge, and signals the exact release.
 * 6. Front crawl begins at the displayed hips and travels one full surface
 *    cycle. Half a cycle and a waypoint off the path are refused.
 * 7. Lap seating rejects a zero descent clock, the actor as their own
 *    partner, and a standing partner with no horizontal thigh support.
 */
export async function test_motions_authoring_base_neutral(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const standing = motionActionContext(body, {});
  measureRise(standing);
  crawlDown(standing);
  slideAndTumbleAdmission(standing);
  coast(standing);
  swing(standing);
  swimPath(standing);
  lapAdmission(standing);
}

function measureRise(standing: IAutoMovieMotionHumanActionContext): void {
  const nominal = AutoMovieMotionHumanBase.measureRise(standing, {});
  const slower = AutoMovieMotionHumanBase.measureRise(
    motionActionContext(standing.body, {}, { tempo: 1.25 }),
    {},
  );
  assert.ok(nclose(nominal.rise, 2));
  assert.ok(nclose(nominal.seatOff, 0.36));
  assert.ok(nclose(slower.rise, 2.5));
  assert.ok(nclose(slower.seatOff * slower.rise, 0.9));
}

function crawlDown(standing: IAutoMovieMotionHumanActionContext): void {
  const phases = transitionClock(standing);
  const props: IAutoMovieMotionHumanBase.ICrawlDown<
    "start" | "move" | "middle" | "settle" | "end"
  > = {
    phases,
    start: "move",
    palms: "middle",
    end: "settle",
    posture: "quadruped",
  };
  const part = AutoMovieMotionHumanBase.crawlDown(standing, props);
  assert.equal(part.ends?.kind, "crouched");
  assert.equal(event(part, "palms"), 0.75);
  assert.equal(event(part, "down"), 1.5);
  for (const side of ["left", "right"] as const) {
    const palm = part.contacts.find(({ part }) => part === `${side}Hand`);
    const lowerLeg = part.contacts.find(
      ({ part }) => part === `${side}LowerLeg`,
    );
    assert.ok(palm?.kind === "plant" && palm.support.kind === "ground");
    assert.ok(lowerLeg?.kind === "bear" && lowerLeg.support.kind === "ground");
    assert.ok(nclose(palm.start * phases.end, 0.75));
    assert.ok(
      0.25 < lowerLeg.start * phases.end && lowerLeg.start < palm.start,
    );
    assert.ok(
      lowerLeg.material && Math.abs(lowerLeg.material.clearance) < 0.005,
    );
    assert.equal(palm.end, 1);
    assert.equal(lowerLeg.end, 1);
  }

  const display = motionActionContext.prepareDisplay(standing.body);
  const read = prepareRead(standing, phases, part);
  const hips = (time: number): IAutoMovieVector3 =>
    display(read(time)).bones[AutoMovieEngineBoneIndex.hips]!.worldPosition;
  const first = hips(0.125);
  assert.ok(first.y - hips(1.5).y > standing.body.measure.shank / 2);
  assert.ok(vclose(hips(1.75), hips(1.5)));
  assert.ok(vclose(hips(0.125), first));
  refuses("affordance", "posture", () =>
    AutoMovieMotionHumanBase.crawlDown(standing, { ...props, posture: "prone" }),
  );
  refuses("parameter", "palms", () =>
    AutoMovieMotionHumanBase.crawlDown(standing, { ...props, palms: "move" }),
  );
}

function slideAndTumbleAdmission(
  standing: IAutoMovieMotionHumanActionContext,
): void {
  const back: IAutoMovieMotionHumanPosture = {
    ...standing.entry.posture,
    root: ZERO,
    pitch: -90,
    limbs: {},
  };
  const height = AutoMovieMotionHumanPose.prepareRest(standing, {
    support: { type: "world", transform: { position: ZERO, rotation: IDENTITY } },
  })(back);
  const posture = { ...back, root: { ...ZERO, y: height } };
  const body = standing.body;
  const lying = motionActionContext(
    body,
    {},
    {
      posture,
      base: { kind: "lying" },
      supports: [{ part: "back", kind: "bear", support: { kind: "ground" } }],
    },
  );
  const phases = transitionClock(lying);
  const props: IAutoMovieMotionHumanBase.ISlide<
    "start" | "move" | "middle" | "settle" | "end"
  > = {
    phases,
    part: "back",
    start: "move",
    end: "settle",
    velocity: { x: 2, y: 0, z: 0 },
    friction: 0.5,
  };
  const part = AutoMovieMotionHumanBase.slide(lying, props);
  const acceleration = 0.5 * 9.80665;
  const stopAfter = 2 / acceleration;
  assert.equal(event(part, "slide"), 0.25);
  assert.ok(nclose(event(part, "stopped"), 0.25 + stopAfter));
  assert.equal(part.ends?.kind, "lying");
  assert.deepEqual(
    part.contacts.map(({ part, kind, start, end }) => ({
      part,
      kind,
      start,
      end,
    })),
    [{ part: "back", kind: "bear", start: 0, end: 1 }],
  );
  const read = prepareRead(lying, phases, part);
  const checkpoint = {
    x: 2 * 0.2 - acceleration * 0.2 ** 2 / 2,
    y: height,
    z: 0,
  };
  const stopped = { x: 2 ** 2 / (2 * acceleration), y: height, z: 0 };
  assert.ok(vclose(read(0.45).root, checkpoint));
  assert.ok(vclose(read(1.75).root, stopped));
  assert.ok(vclose(read(0.45).root, checkpoint));
  assert.ok(vclose(read(0.125).root, posture.root));
  refuses("parameter", "velocity", () =>
    AutoMovieMotionHumanBase.slide(lying, {
      ...props,
      velocity: { x: 2, y: 0.1, z: 0 },
    }),
  );
  const unsupported = motionActionContext(
    body,
    {},
    {
      posture,
      base: { kind: "lying" },
      supports: [],
    },
  );
  refuses("reach", "on", () =>
    AutoMovieMotionHumanBase.tumble(unsupported, {
      phases,
      axis: "vertical",
      turns: 1,
      start: "move",
      end: "settle",
    }),
  );
}

function coast(standing: IAutoMovieMotionHumanActionContext): void {
  const origin = { x: 0.4, y: 2, z: -0.5 };
  const airborne = motionActionContext(
    standing.body,
    {},
    {
      posture: { ...standing.entry.posture, root: origin, limbs: {} },
      base: { kind: "airborne" },
      supports: [],
      velocity: { x: 0.8, y: 0.25, z: -0.4 },
    },
  );
  const phases = transitionClock(airborne);
  const part = AutoMovieMotionHumanBase.coast(airborne, { phases });
  assert.equal(part.ends?.kind, "airborne");
  assert.deepEqual(part.contacts, []);
  const read = prepareRead(airborne, phases, part);
  assert.ok(vclose(read(1.5).root, { x: 1.6, y: 2.375, z: -1.1 }));
  assert.ok(vclose(read(0.5).root, { x: 0.8, y: 2.125, z: -0.7 }));
  assert.ok(vclose(read(0).root, origin));
  refuses("base", "base", () =>
    AutoMovieMotionHumanBase.coast(standing, { phases }),
  );
}

function swing(standing: IAutoMovieMotionHumanActionContext): void {
  const body = standing.body;
  const display = motionActionContext.prepareDisplay(body);
  const mass = AutoMovieEngineKinematics.prepareAutoMovieMassModel(
    body.massModel,
  );
  const palm = body.surfaces.regions.palmLeft;
  const projectPalm = AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(
    palm,
  );
  const raised: IAutoMovieMotionHumanPosture = {
    ...standing.entry.posture,
    root: { x: 0, y: 2, z: 0 },
    yaw: 0,
    pitch: 0,
    roll: 0,
    joints: { ...standing.entry.posture.joints, leftUpperArm: [155, 0, 0] },
    limbs: {},
  };
  const raisedBones = display(raised).bones;
  const pivot = projectPalm(raisedBones[AutoMovieEngineBoneIndex[palm.bone]]!);
  const initialCentre = mass.pose(raisedBones).centre;
  assert.ok(initialCentre.y < pivot.y, "the bar is above the centre of mass");
  const opening = Math.atan2(
    pivot.z - initialCentre.z,
    pivot.y - initialCentre.y,
  );
  const amplitude = 20;
  const pitch = amplitude - opening / AutoMovieEngineQuaternion.DEG2RAD;
  const radians = pitch * AutoMovieEngineQuaternion.DEG2RAD;
  const y = raised.root.y - pivot.y;
  const z = raised.root.z - pivot.z;
  const posture: IAutoMovieMotionHumanPosture = {
    ...raised,
    pitch,
    root: {
      x: raised.root.x,
      y: pivot.y + y * Math.cos(radians) - z * Math.sin(radians),
      z: pivot.z + y * Math.sin(radians) + z * Math.cos(radians),
    },
  };
  const hanging = motionActionContext(
    body,
    {},
    {
      posture,
      base: { kind: "hanging" },
      props: [
        {
          subject: "bar",
          frame: { position: pivot, rotation: IDENTITY },
          points: { grip: { point: ZERO, normal: { x: 0, y: 1, z: 0 } } },
          fixed: true,
        },
      ],
      supports: [
        {
          part: "leftHand",
          kind: "grip",
          support: { kind: "prop", subject: "bar", point: "grip" },
        },
      ],
    },
  );
  const holds: readonly IAutoMovieMotionHumanBase.IHold[] = [
    {
      effector: { type: "hand", side: "left" },
      target: { type: "site", entity: "bar", site: "grip" },
    },
  ];
  const measured = AutoMovieMotionHumanBase.measureSwing(hanging, {
    holds,
    amplitude,
  });
  assert.ok(
    measured.success,
    "the displayed palm and its fixed bar admit a swing",
  );
  const { period, speed } = measured;
  assert.ok(period > 0 && speed > 0);
  const phases = AutoMovieMotionHumanPhases.sequence(hanging, {
    phases: [{ name: "cycle", length: period, fixed: true, event: false }],
  });
  const part = AutoMovieMotionHumanBase.swing(hanging, {
    phases,
    holds,
    amplitude,
    start: "start",
    end: "end",
    release: true,
  });
  assert.equal(part.ends?.kind, "airborne");
  assert.ok(nclose(event(part, "bottom1"), period / 4));
  assert.ok(nclose(event(part, "bottom2"), 3 * period / 4));
  assert.equal(event(part, "release"), period);
  const read = prepareRead(hanging, phases, part);
  const bottom = display(read(period / 4)).bones;
  const centre = mass.pose(bottom).centre;
  assert.ok(
    vclose(projectPalm(bottom[AutoMovieEngineBoneIndex[palm.bone]]!), pivot),
  );
  assert.ok(nclose(centre.z, pivot.z) && centre.y < pivot.y);
  const dt = 1e-4;
  const hips = (time: number): IAutoMovieVector3 =>
    display(read(time)).bones[AutoMovieEngineBoneIndex.hips]!.worldPosition;
  const before = hips(period / 4 - dt);
  const after = hips(period / 4 + dt);
  assert.ok(nclose(Math.hypot(
    after.x - before.x,
    after.y - before.y,
    after.z - before.z,
  ) / (2 * dt), speed, 1e-5));
}

function swimPath(standing: IAutoMovieMotionHumanActionContext): void {
  const body = standing.body;
  const display = motionActionContext.prepareDisplay(body);
  const hip = (posture: IAutoMovieMotionHumanPosture): IAutoMovieVector3 =>
    display(posture).bones[AutoMovieEngineBoneIndex.hips]!.worldPosition;
  const posture = { ...standing.entry.posture, root: ZERO, limbs: {} };
  const trial = motionActionContext(
    body,
    {},
    {
      posture,
      base: { kind: "immersed" },
      supports: [],
    },
  );
  const phases = AutoMovieMotionHumanPhases.sequence(trial, {
    phases: [
      { name: "stroke", length: 1.4, fixed: true, event: false },
      { name: "settle", length: 0.4, fixed: true, event: false },
    ],
  });
  const stroke = "frontCrawl";
  const water = 0;
  const depthReference = AutoMovieMotionHumanBase.swim(trial, {
    stroke,
    water,
    cycles: 1,
    phases,
    start: "start",
    end: "settle",
  });
  const depth = hip(prepareRead(trial, phases, depthReference)(0)).y;
  const immersed = motionActionContext(
    body,
    {},
    {
      posture: { ...posture, root: { ...ZERO, y: depth - hip(posture).y } },
      base: { kind: "immersed" },
      supports: [],
    },
  );
  const origin = hip(immersed.entry.posture);
  assert.ok(Math.abs(origin.z - immersed.entry.posture.root.z) > 0.005);
  const middle = { ...origin, z: origin.z + 0.7 };
  const last = { ...origin, z: origin.z + 1.4 };
  const path = [middle, last];
  const measured = AutoMovieMotionHumanBase.measureSwim(immersed, {
    stroke,
    water,
    path,
  });
  if (!measured.success)
    assert.fail(
      `${measured.kind}/${measured.axis}: ${measured.reason} (${JSON.stringify(measured.value)})`,
    );
  assert.equal(measured.cycles, 1);
  assert.ok(nclose(measured.duration, 1.4));
  const part = AutoMovieMotionHumanBase.swim(immersed, {
    stroke,
    water,
    path,
    phases,
    start: "start",
    end: "settle",
  });
  assert.equal(part.ends?.kind, "immersed");
  assert.deepEqual(part.contacts, []);
  assert.equal(event(part, "stroke1"), 0);
  assert.ok(nclose(event(part, "relax"), 1.4));
  const read = prepareRead(immersed, phases, part);
  assert.ok(
    vclose(hip(read(1.6)), last, 0.005),
    "the hips hold the final waypoint",
  );
  assert.ok(
    vclose(hip(read(1.4)), last, 0.005),
    "the hips reach the final waypoint at relax",
  );
  assert.ok(
    vclose(hip(read(0.7)), middle, 0.005),
    "the hips pass the middle waypoint",
  );
  assert.ok(
    vclose(hip(read(0)), origin, 0.005),
    "the hips enter without a position jump",
  );
  for (const [rejected, reason] of [
    [[middle], "whole number of stroke cycles"],
    [[{ ...middle, x: middle.x + 0.2 }, last], "waypoint 1 falls off"],
  ] as const) {
    const failure = AutoMovieMotionHumanBase.measureSwim(immersed, {
      stroke,
      water,
      path: rejected,
    });
    assert.ok(!failure.success);
    assert.equal(failure.kind, "parameter");
    assert.equal(failure.axis, "path");
    assert.ok(failure.reason.includes(reason), failure.reason);
  }
}

function lapAdmission(standing: IAutoMovieMotionHumanActionContext): void {
  const actor = motionActionContext(
    standing.body,
    {},
    {
      partners: [
        {
          subject: "partner",
          body: standing.body,
          plan: {
            end: 2,
            events: [],
            contacts: [],
            posture: () => standing.entry.posture,
            base: { kind: "standing" },
          },
        },
      ],
    },
  );
  const phases = transitionClock(actor);
  refuses("parameter", "seated", () =>
    AutoMovieMotionHumanBase.lap(actor, {
      phases,
      partner: "partner",
      times: { seated: "start" },
    }),
  );
  refuses("parameter", "partner", () =>
    AutoMovieMotionHumanBase.lap(actor, {
      phases,
      partner: actor.subject,
      times: { seated: "settle" },
    }),
  );
  refuses("base", "partner", () =>
    AutoMovieMotionHumanBase.lap(actor, {
      phases,
      partner: "partner",
      times: { seated: "settle" },
    }),
  );
}

function transitionClock(context: IAutoMovieMotionHumanActionContext) {
  return AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "wait", length: 0.25, fixed: true, event: false },
      { name: "move", length: 0.5, fixed: true, event: false },
      { name: "middle", length: 0.75, fixed: true, event: false },
      { name: "settle", length: 0.5, fixed: true, event: false },
    ],
  });
}

function prepareRead(
  context: IAutoMovieMotionHumanActionContext,
  phases: IAutoMovieMotionHumanPhases<string>,
  base: IAutoMovieMotionHumanPreparedPart,
): (time: number) => IAutoMovieMotionHumanPosture {
  const motion = AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base,
    parts: [],
  });
  const read = AutoMovieMotionHumanEvaluator.prepareRead(context.body, motion);
  return (time) => read(time, [], undefined, context.entry.posture);
}

function event(part: IAutoMovieMotionHumanPreparedPart, name: string): number {
  const reached = part.events.find((event) => event.name === name);
  assert.ok(reached, name);
  return reached.time;
}

function refuses(
  kind: AutoMovieMotionHumanRefusal["kind"],
  axis: string,
  task: () => unknown,
): void {
  const failure = captureRefusal(AutoMovieMotionHumanRefusal, task);
  assert.ok(failure);
  assert.equal(failure.kind, kind);
  assert.equal(failure.axis, axis);
}

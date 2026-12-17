import {
  AutoMovieCoreEntity,
  AutoMovieCoreGravity,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieArticulatedRig,
  IAutoMovieEntity,
  IAutoMovieJoint,
  IAutoMovieMotionBranch,
  IAutoMovieMotionCourse,
  IAutoMovieMotionMoved,
  IAutoMovieMotionMovementEntity,
  IAutoMovieMotionPose,
  IAutoMovieMotionTravel,
  IAutoMovieMotionTravelBand,
  IAutoMovieMotionTravelSway,
  IAutoMovieMotionTravelTrack,
  IAutoMovieMotionTravelWings,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { fixtureEntities } from "../../test/motions/fixtureEntities";
import type { MovementError } from "./MovementError";
import type { MovementResult } from "./MovementResult";
import { prepareEntityMovement } from "./prepareEntityMovement";

const ORIGIN: IAutoMovieRigidTransform = fixtureEntities.ORIGIN;

describe("prepareEntityMovement", () => {
  test("a pumped swing widens each half swing and rests at its turning points", () => {
    const body: Body = only(play(fixtureEntities.swing(), [{
      type: "swing",
      link: "hanger",
      length: 2,
      start: 20,
      epoch: 1,
      halves: 6,
      pumps: 4,
      increment: 3,
      limit: 80,
    }]));
    const half: number = Math.PI * Math.sqrt(2 / AutoMovieCoreGravity.STANDARD);
    for (const [k, angle] of [20, -23, 26, -29, 32, -32, 32].entries()) {
      const t: number = 1 + k * half;
      close(body.pose(t).travels.hanger!, angle);
      if (k > 0) close(cue(body, `turn${k}`), t);
      close(speed(body, "hanger", t), 0, 1e-3);
    }
    close(body.pose(-5).travels.hanger!, 20);
    close(body.pose(90).travels.hanger!, 32);
    assert.deepEqual(body.cycles.map(({ name }) => name), ["swing"]);
  });

  test("a released turntable keeps the rate it had", () => {
    const turn = (release: number): MovementResult<IAutoMovieMotionMoved> =>
      play(fixtureEntities.turntable(), [
        { ...track("spindle", 2, 4, 0, 32), release },
      ]);
    const body: Body = only(turn(3));
    for (const [t, angle] of [[1, 0], [3, 16], [4, 46], [23, 616]] as const)
      close(body.pose(t).travels.spindle!, angle);
    close(only(turn(4)).pose(30).travels.spindle!, 32);
    assert.equal(finding(turn(4.1)).path, "$input.travels[0].release");
  });

  test("a joint that cannot turn on is not let go", () => {
    assert.equal(
      finding(play(fixtureEntities.door(), [
        { ...track("leaf", 0, 1, 0, 60), release: 0.5 },
      ])).path,
      "$input.travels[0].link",
    );
  });

  test("a link's moves follow each other without a jump", () => {
    const twice = (start: number, from: number): MovementResult<IAutoMovieMotionMoved> =>
      play(fixtureEntities.door(), [
        track("leaf", 0, 1, 0, 60),
        track("leaf", start, start + 1, from, 0),
      ]);
    const body: Body = only(twice(2, 60));
    for (const [t, angle] of [[0, 0], [1, 60], [1.5, 60], [3, 0], [9, 0]] as const)
      close(body.pose(t).travels.leaf!, angle);
    assert.deepEqual([body.start, body.end], [0, 3]);
    assert.equal(finding(twice(0.5, 60)).kind, "temporal");
    assert.equal(finding(twice(2, 50)).path, "$input.travels[1]");
  });

  test("a locked door plays up to the moment its bolt stops it", () => {
    const open = (start: number): MovementResult<IAutoMovieMotionMoved> =>
      play(fixtureEntities.lockedDoor(), [
        track("key", 0, 1, 0, 90),
        track("leaf", start, start + 1, 0, 80),
      ]);
    const unlocked: Body = only(open(1));
    close(unlocked.pose(2).travels.leaf!, 80);
    const early: MovementResult<IAutoMovieMotionMoved> = open(0.1);
    assert.ok(!early.success && early.value !== null);
    const stopped: Body = early.value.bodies[0]!;
    assert.ok(stopped.pose(9).travels.leaf! < 1);
    assert.ok(stopped.pose(9).travels.key! < 90);
  });

  test("a joint past its limit is refused where it leaves it", () => {
    const refused: MovementResult<IAutoMovieMotionMoved> = play(
      fixtureEntities.door(),
      [track("leaf", 0, 2, 0, 140)],
    );
    assert.ok(finding(refused).location!.filmTime! > 1);
    assert.ok(refused.value!.bodies[0]!.pose(9).travels.leaf! <= 110);
  });

  test("a band runs at its speed within its ratings", () => {
    const { entity, path } = fixtureEntities.escalator();
    const band = (
      change: Partial<IAutoMovieMotionTravelBand>,
    ): MovementResult<IAutoMovieMotionMoved> =>
      play(entity, [{
        type: "band",
        link: "flight",
        path,
        incline: 30,
        pitch: 0.4,
        speed: 0.5,
        direction: 1,
        epoch: 2,
        ratings: [{ incline: 30, speed: 0.75 }, { incline: 35, speed: 0.5 }],
        ...change,
      }]);
    close(only(band({})).pose(5).travels.flight!, 1.5);
    close(only(band({ direction: -1 })).pose(5).travels.flight!, -1.5);
    assert.deepEqual(only(band({})).cycles.map(({ name }) => name), ["tread"]);
    assert.equal(finding(band({ speed: 0.6, incline: 32 })).path, "$input.travels[0].speed");
    assert.equal(finding(band({ incline: 40 })).path, "$input.travels[0].incline");
  });

  test("a load rides its holder between two cues and rests where it is let go", () => {
    const placement: IAutoMovieRigidTransform = {
      position: { x: 0.2, y: 0.5, z: 0 },
      rotation: ORIGIN.rotation,
    };
    const moved = (release: string): MovementResult<IAutoMovieMotionMoved> =>
      play(
        fixtureEntities.elevator(),
        [
          { ...track("car", 2, 4, 0, 10), begin: "grip", finish: "drop" },
          track("car", 5, 6, 10, 3),
        ],
        { loads: [{ entity: fixtureEntities.door(), placement, holder: "car", take: "grip", release }] },
      );
    const { bodies } = value(moved("drop"));
    const crate: Body = bodies[1]!;
    const height = (t: number): number => crate.pose(t).root.position.y;
    for (const [t, y] of [[0, 0.5], [2, 0.5], [3, 5.5], [4, 10.5], [6, 10.5]] as const)
      close(height(t), y);
    close(crate.pose(6).root.position.x, 0.2);
    assert.equal(finding(moved("never")).path, "$input.loads[0].release");
    assert.equal(finding(moved("grip")).path, "$input.loads[0].release");
  });

  test("wheels roll without slip over the ground their slide travels", () => {
    const cart: IAutoMovieEntity<string> = rig("cart", [
      ["slide", prismatic({ x: 0, y: 0, z: 1 })],
      ["right", { type: "continuous", axis: { x: 1, y: 0, z: 0 } }],
      ["left", { type: "continuous", axis: { x: -1, y: 0, z: 0 } }],
    ]);
    const body: Body = only(play(cart, [
      { type: "roll", links: ["right", "left"], diameter: 1, along: "slide" },
      track("slide", 0, 2, 0, 3),
    ]));
    for (const t of [0.4, 1, 1.7, 2]) {
      const { slide, right, left }: Travels = body.pose(t).travels;
      close(right! * AutoMovieCoreQuaternion.DEG2RAD * 0.5, slide!);
      close(left!, -right!);
    }
    assert.equal(
      finding(play(cart, [
        { type: "roll", links: ["right"], diameter: 1, along: "slide" },
      ])).path,
      "$input.travels[0].along",
    );
  });

  test("a shaft turns through the integral of its rates", () => {
    const keys = [
      { at: "start", rate: 60 },
      { at: { time: 2 }, rate: 120 },
    ] as const;
    const spin = (change: number | undefined): Body =>
      only(play(
        fixtureEntities.turntable(),
        [{
          type: "rate",
          link: "spindle",
          axis: { x: 0, y: 1, z: 0 },
          unit: "rpm",
          keys,
          ...(change === undefined ? {} : { change }),
        }],
        { start: 0, end: 5 },
      ));
    const eased: Body = spin(1);
    close(eased.pose(2).travels.spindle!, 720);
    close(speed(eased, "spindle", 4), 720, 1e-3);
    // An eased change spends the mean of both rates.
    close(eased.pose(3).travels.spindle!, 720 + 540);
    const ramp: Body = spin(undefined);
    close(ramp.pose(2).travels.spindle!, 2 * 540);
    close(ramp.pose(9).travels.spindle!, ramp.pose(5).travels.spindle!);
  });

  test("a wing beats evenly on both sides within its hinges", () => {
    const bird = (limit: number): IAutoMovieEntity<string> =>
      rig("bird", [
        ["leftWing", revolute({ x: 0, y: 0, z: 1 }, limit)],
        ["rightWing", revolute({ x: 0, y: 0, z: -1 }, limit)],
      ]);
    const wings: IAutoMovieMotionTravelWings = {
      type: "wings",
      mode: "flap",
      shoulders: { left: "leftWing", right: "rightWing" },
      mass: 0.5,
      span: 1,
      area: 0.1,
      amplitude: 60,
    };
    const body: Body = only(play(bird(60), [wings], { start: 1, end: 3 }));
    let greatest: number = 0;
    for (let t: number = 1; t <= 3; t += 1 / 240) {
      const { leftWing, rightWing }: Travels = body.pose(t).travels;
      close(leftWing!, rightWing!);
      greatest = Math.max(greatest, Math.abs(leftWing!));
    }
    assert.ok(greatest > 29 && greatest <= 30);
    assert.deepEqual(body.cycles.map(({ name }) => name), ["wingbeat"]);
    assert.equal(finding(play(bird(20), [wings])).kind, "rom");
  });

  test("a body wave reads alike on hinges and as separate links", () => {
    const links: readonly number[] = [0.2, 0.2, 0.2, 0.2];
    const wave: IAutoMovieMotionTravel = {
      type: "wave",
      links,
      plane: { x: 1, y: 0, z: 0 },
      shape: { type: "serpenoid", winding: 30 },
      wavelength: 0.8,
      frequency: 1,
    };
    const hinges: readonly string[] = ["a", "b", "c"];
    const bones: IAutoMovieArticulatedRig.IBone<string>[] = [
      bone("head", null, ORIGIN.position, { type: "fixed" }),
      ...hinges.map((link, i) =>
        bone(
          link,
          hinges[i - 1] ?? "head",
          { x: 0, y: 0, z: -links[i]! },
          revolute({ x: 0, y: 1, z: 0 }, 90),
        )),
    ];
    const snake: Body = only(play(entity("snake", bones), [{ ...wave, hinges }]));
    const parts: readonly Body[] = value(play(undefined, [wave])).bodies;
    assert.equal(parts.length, links.length);
    const { pose } = AutoMovieCoreEntity.prepare(snake.entity!);
    for (const t of [0, 0.3, 0.8]) {
      const { links: posed } = pose(snake.pose(t));
      for (const [i, link] of ["head", ...hinges].entries()) {
        const separate: IAutoMovieRigidTransform = parts[i]!.pose(t).root;
        assert.ok(
          AutoMovieCoreVector3.distance(posed[link]!.position, separate.position) < 1e-6,
        );
        assert.ok(
          AutoMovieCoreQuaternion.angle(posed[link]!.rotation, separate.rotation) < 1e-3,
        );
      }
    }
  });

  test("a branch bends downwind from a base that stays", () => {
    const sway: IAutoMovieMotionTravelSway = {
      type: "sway",
      wind: {
        mean: { x: 8, y: 0, z: 0 },
        gusts: { intensity: 0.2, length: 20, seed: "grove" },
      },
      branches: [{ base: ORIGIN.position, direction: { x: 0, y: 1, z: 0 }, branch: BRANCH }],
    };
    const [placed]: readonly Body[] = value(play(undefined, [sway])).bodies;
    const tree: IAutoMovieEntity<string> = entity("tree", [
      bone("trunk", null, ORIGIN.position, { type: "fixed" }),
      {
        ...bone("limb", "trunk", ORIGIN.position, revolute({ x: 0, y: 0, z: -1 }, 120)),
        // The limb's +X stands upright.
        rest: {
          translation: ORIGIN.position,
          rotation: AutoMovieCoreQuaternion.prepareAxisAngle({ x: 0, y: 0, z: 1 })(90),
          scale: { x: 1, y: 1, z: 1 },
        },
      },
    ]);
    const hinged: Body = only(play(tree, [
      { ...sway, branches: [{ link: "limb", branch: BRANCH }] },
    ]));
    for (const t of [2, 0.5, 7]) {
      const frame: IAutoMovieRigidTransform = placed!.pose(t).root;
      const tip: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
        frame.rotation,
        { x: 1, y: 0, z: 0 },
      );
      assert.deepEqual(frame.position, ORIGIN.position);
      assert.ok(tip.x > 0);
      close(
        hinged.pose(t).travels.limb! * AutoMovieCoreQuaternion.DEG2RAD,
        Math.atan2(tip.x, tip.y),
      );
    }
  });

  test("cars follow one another along the path the first one runs on", () => {
    const { bodies } = value(prepareEntityMovement(
      {
        type: "entity",
        course: {
          type: "path",
          path: { points: [ORIGIN.position, { x: 0, y: 0, z: 100 }], join: "straight" },
          run: [{ time: 0, distance: 30 }, { time: 10, distance: 60 }],
        },
        travels: [{
          type: "trail",
          links: [
            { id: "engine", length: 8, gap: 1 },
            { id: "coach", length: 10 },
          ],
        }],
      },
      none,
    ));
    assert.equal(bodies.length, 2);
    for (const t of [0, 5, 10]) {
      close(bodies[0]!.pose(t).root.position.z, 30 + 3 * t);
      close(bodies[1]!.pose(t).root.position.z, 30 + 3 * t - 9);
    }
  });

  test("a weighted beam turns on its own weight and lets its load go on the way", () => {
    const engine: IAutoMovieEntity<string> = rig("engine", [
      ["beam", revolute({ x: -1, y: 0, z: 0 }, 225)],
    ]);
    const fall = (release: number): MovementResult<IAutoMovieMotionMoved> =>
      play(engine, [{
        type: "lever",
        link: "beam",
        start: 1,
        long: { length: 5, load: 50 },
        short: { length: 1, load: 4000 },
        mass: 300,
        cocked: 45,
        release,
      }]);
    const body: Body = only(fall(60));
    close(body.pose(0).travels.beam!, -45);
    close(cue(body, "release"), 1);
    close(body.pose(cue(body, "launch")).travels.beam!, 60, 1e-6);
    // Its energy is the fall of the two loads and the beam.
    const angle: number = body.pose(cue(body, "launch")).travels.beam!;
    const rate: number =
      speed(body, "beam", cue(body, "launch")) * AutoMovieCoreQuaternion.DEG2RAD;
    const height = (degrees: number): number =>
      Math.sin(degrees * AutoMovieCoreQuaternion.DEG2RAD) *
      (50 * 5 - 4000 * 1 + 300 * 2);
    const moment: number = 50 * 25 + 4000 + (300 * (125 + 1)) / 18;
    close(
      (moment * rate ** 2) / 2 / (AutoMovieCoreGravity.STANDARD * (height(-45) - height(angle))),
      1,
      1e-3,
    );
  });

  test("a stated window holds the pose and the pace it has there", () => {
    const course: IAutoMovieMotionCourse = {
      type: "orbit",
      entry: {
        position: { x: 0, y: 0, z: 7e6 },
        velocity: { x: 7546, y: 0, z: 0 },
      },
      epoch: 0,
      mu: 3.986e14,
    };
    const { bodies } = value(prepareEntityMovement(
      { type: "entity", course, start: 10, end: 20 },
      none,
    ));
    const body: Body = bodies[0]!;
    assert.deepEqual(body.pose(30).root, body.pose(20).root);
    assert.deepEqual(body.pose(-30).root, body.pose(10).root);
    assert.ok(AutoMovieCoreVector3.length(body.rate(15)!.velocity) > 7000);
    assert.equal(AutoMovieCoreVector3.length(body.rate(30)!.velocity), 0);
    assert.equal(
      finding(prepareEntityMovement({ type: "entity", course, start: 2, end: 2 }, none)).path,
      "$input.end",
    );
  });

  test("a joint that refuses still leaves the root its course", () => {
    const refused: MovementResult<IAutoMovieMotionMoved> = prepareEntityMovement(
      {
        type: "entity",
        entity: fixtureEntities.door(),
        course: {
          type: "path",
          path: { points: [ORIGIN.position, { x: 0, y: 0, z: 10 }], join: "straight" },
          run: [{ time: 0, distance: 0 }, { time: 2, distance: 4 }],
        },
        travels: [{ type: "held", link: "handle", value: 0 }],
      },
      none,
    );
    assert.equal(finding(refused).path, "$input.travels[0].link");
    close(refused.value!.bodies[0]!.pose(1).root.position.z, 2);
  });
});

type Body = IAutoMovieMotionMoved.IBody;
type Travels = IAutoMovieMotionPose["travels"];

const BRANCH: IAutoMovieMotionBranch = {
  length: 2,
  radius: 0.03,
  tip: 0.01,
  stiffness: 8e9,
  density: 700,
  leaves: 0.5,
  damping: 0.1,
};

function none(): never {
  return assert.fail("the movement names no other movement");
}

function play(
  entity: IAutoMovieEntity<string> | undefined,
  travels: readonly IAutoMovieMotionTravel[],
  rest: Partial<IAutoMovieMotionMovementEntity> = {},
): MovementResult<IAutoMovieMotionMoved> {
  return prepareEntityMovement(
    {
      type: "entity",
      ...(entity === undefined ? {} : { entity }),
      travels,
      ...rest,
    },
    none,
  );
}

function track(
  link: string,
  start: number,
  end: number,
  from: number,
  to: number,
): IAutoMovieMotionTravelTrack {
  return {
    type: "track",
    link,
    profile: { type: "minimum-jerk", start, end, from, to },
  };
}

function value(result: MovementResult<IAutoMovieMotionMoved>): IAutoMovieMotionMoved {
  if (!result.success)
    assert.fail(result.errors.map(({ path, reason }) => `${path}: ${reason}`).join("\n"));
  return result.value;
}

function only(result: MovementResult<IAutoMovieMotionMoved>): Body {
  const { bodies } = value(result);
  assert.equal(bodies.length, 1);
  return bodies[0]!;
}

function finding(result: MovementResult<IAutoMovieMotionMoved>): MovementError {
  assert.ok(!result.success);
  return result.errors[0]!;
}

function cue(body: Body, name: string): number {
  const found = body.instants.find((instant) => instant.name === name);
  assert.ok(found, body.instants.map((instant) => instant.name).join(", "));
  return found.time;
}

/** A joint's speed, units a second. */
function speed(body: Body, link: string, t: number): number {
  const step: number = 1e-5;
  return (
    (body.pose(t + step).travels[link]! - body.pose(t - step).travels[link]!) /
    (2 * step)
  );
}

function close(actual: number, expected: number, tolerance: number = 1e-9): void {
  assert.ok(
    Math.abs(actual - expected) <= tolerance * Math.max(1, Math.abs(expected)),
    `${actual} is not ${expected}`,
  );
}

function revolute(axis: IAutoMovieVector3, limit: number): IAutoMovieJoint {
  return { type: "revolute", axis, limit: { type: "range", min: -limit, max: limit } };
}

function prismatic(axis: IAutoMovieVector3): IAutoMovieJoint {
  return { type: "prismatic", axis, limit: { type: "range", min: -10, max: 10 } };
}

function bone(
  link: string,
  parent: string | null,
  translation: IAutoMovieVector3,
  joint: IAutoMovieJoint,
): IAutoMovieArticulatedRig.IBone<string> {
  const rotation: IAutoMovieQuaternion = { ...ORIGIN.rotation };
  return {
    bone: link,
    parent,
    rest: { translation, rotation, scale: { x: 1, y: 1, z: 1 } },
    joint,
  };
}

/** Joints that all stand on one fixed frame. */
function rig(
  id: string,
  joints: readonly (readonly [link: string, joint: IAutoMovieJoint])[],
): IAutoMovieEntity<string> {
  return entity(id, [
    bone("frame", null, ORIGIN.position, { type: "fixed" }),
    ...joints.map(([link, joint]) => bone(link, "frame", ORIGIN.position, joint)),
  ]);
}

function entity(
  id: string,
  bones: IAutoMovieArticulatedRig.IBone<string>[],
): IAutoMovieEntity<string> {
  return {
    id,
    profile: null,
    rig: { id, bones },
    bodies: [],
    sites: [],
    slots: [],
    effectors: [],
  };
}

import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieRig, IAutoMovieRigLink, IAutoMovieStaging } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsMotionPlaying } from "../../services/AutoMovieKinematicsMotionPlaying";
import { departureOf } from "../flight-timing/departureOf";
import { readPose } from "../frame-moving/readPose";
import type { IPasses } from "../leg-solving/IPasses";
import { playSteps } from "../leg-solving/playSteps";
import { curveState } from "../motion-measuring/curveState";
import { writeMovement } from "../piece-joining/writeMovement";
import { acceptStaged } from "../test/acceptStaged";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { momentAt } from "../test/trial/momentAt";
import { offsetFrom } from "../test/trial/offsetFrom";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { timeStaging } from "../test/trial/timeStaging";
import { turnBy } from "../test/trial/turnBy";
import { impactsAt } from "./impactsAt";
import { strikesAt } from "./strikesAt";

const HIT = 0.9;
const ZERO = TRIAL_ORIGIN.position;
const tip = {
  x: 0,
  y: 0.6 + 0.5 * (AutoMovieGeometryMath.sin(AutoMovieGeometryMath.radians(10)) + AutoMovieGeometryMath.sin(AutoMovieGeometryMath.radians(-60))),
  z: 0.5 * (AutoMovieGeometryMath.cos(AutoMovieGeometryMath.radians(10)) + AutoMovieGeometryMath.cos(AutoMovieGeometryMath.radians(-60))),
};

/** Two 0.5 m bars meet a one kilogram pad with the rounded cap of the second bar. */
function blow(faster: number, wish: boolean, incoming = 0, offset = 0): IAutoMovieStaging {
  const bar = (id: string): IAutoMovieRigLink => ({
    id,
    mass: {
      mass: 2, centre: { ...ZERO, z: 0.25 },
      moments: { x: 1 / 24, y: 1 / 24, z: 0.0004 }, products: ZERO,
    },
    solids: [{
      kind: "capsule", id: id + "Hull", material: "steel", radius: 0.02, halfLength: 0.23,
      transform: { position: { ...ZERO, z: 0.25 }, rotation: turnBy("x", 90) },
    }],
  });
  const arm: IAutoMovieRig = {
    type: "rig", id: "arm",
    materials: [{ id: "steel", friction: 0.5, restitution: 0, compliance: 0, damping: 0 }],
    links: [{ id: "post", mass: null, solids: [] }, bar("near"), bar("far")],
    joints: ([
      ["lift", "post", "near", 0.6, 0, -60, 100, 40],
      ["bend", "near", "far", 0, 0.5, -160, -5, -80],
    ] as const).map(([id, parent, child, y, z, least, most, rest]) => ({
      id, parent, child, frame: { ...TRIAL_ORIGIN, position: { x: 0, y, z } },
      motion: { type: "axes", axes: [{
        id: "about", motion: "turn", direction: { ...ZERO, x: -1 },
        range: { least, most }, rest, speed: 720, acceleration: 7200,
      }] },
    })),
    sites: [{
      id: "tip", material: "steel", surface: { type: "point" },
      on: { type: "link", id: "far", frame: { position: { ...ZERO, z: 0.5 }, rotation: turnBy("x", 90) } },
    }],
  };
  const pad = createBlockRig({ id: "pad", half: { x: 0.06, y: 0.06, z: 0.06 }, mass: 1, sites: [] });
  const at = atMoment("hit");
  const open = { type: "open" } as const;
  const staging: IAutoMovieStaging = {
    ...TRIAL_SETTING, id: "blow", end: atMoment("end"), gravity: ZERO,
    tolerance: { distance: 0.001, angle: 0.5, time: 0.001 },
    bodies: [
      placeBody("arm", arm, { values: [{ of: "lift", value: 40 }, { of: "bend", value: -80 }] }, true),
      placeBody("pad", pad, {
        place: { ...TRIAL_ORIGIN, position: { ...tip, z: tip.z + 0.01 + 0.06 + offset } },
        ...(incoming === 0 ? {} : { velocity: { linear: { ...ZERO, z: incoming } } }),
      }),
    ],
    statements: [
      momentAt("start", 0), momentAt("turn", 0.5), momentAt("hit", HIT),
      momentAt("finish", 1.3), momentAt("end", 2.5),
      {
        type: "meeting", id: "touch", during: spanOf(atMoment("start")),
        a: { bodies: ["arm"], only: [{ body: "arm", part: "far" }] },
        b: { bodies: ["pad"] }, law: { type: "solid", rebound: 0.5 },
      },
      ...([["lift", 0.3, 45, 10, 0.7], ["bend", 0.2, -130, -70, 0.6]] as const)
        .map(([of, begins, turn, value, share]) => {
          const ramp = { ...at, offset: -begins / faster };
          return {
            type: "base" as const, id: of, body: "arm", during: spanOf(atMoment("start"), atMoment("finish")),
            keys: [{ at: ramp, values: [{ of, value: turn }] }, { at, values: [{ of, value }] }],
            pace: { type: "eased" as const, passes: share }, ramp,
          };
        }),
      {
        type: "goal", id: "arrives", when: { type: "moment", at }, approach: { from: atMoment("start") },
        aim: { type: "frame", frame: onBody("arm", "tip"), in: offsetFrom(TRIAL_WORLD, tip),
          hold: { turnX: open, turnY: open, turnZ: open } },
      },
      ...(wish ? [{
        type: "goal" as const, id: "quick", when: { type: "moment" as const, at },
        aim: { type: "frame" as const, frame: onBody("pad"), in: TRIAL_WORLD,
          hold: { x: open, y: open, z: open, turnX: open, turnY: open, turnZ: open },
          velocity: { linear: { ...ZERO, z: 1 } }, speedTolerance: 0.05 },
      }] : []),
    ],
  };
  return staging;
}

test.each([[1, false], [1.1, false], [1, true]] as const)(
  "the pad leaves with its gain at speed scale %d, requested departure %s",
  (faster, wish) => {
    const input = timeStaging(blow(faster, wish));
    const calls: unknown[] = [];
    const told: string[] = [];
    const passes: IPasses = {
      ...input.passes,
      tell: ({ reason }) => { told.push(reason); },
      moveMass: (unit, request) => {
        const result = input.passes.moveMass(unit, request);
        for (const [i, group] of request.groups.entries()) {
          if (!group.bodies.includes(1)) continue;
          const phases = group.phases.filter(({ interval }) => interval.start <= HIT && HIT <= interval.end);
          const records = result.value.groups[i]!.masses.filter(({ interval }) => interval.start <= HIT && HIT <= interval.end);
          calls.push({
            unit, start: group.start.velocity,
            phases: phases.map(({ interval, pushes }) => ({ interval, pushes })),
            records: records.map(({ interval, centre }) => ({
              interval, rate: [...curveState(centre, HIT, interval.start === HIT ? "right" : "left")[1]],
            })),
          });
        }
        return result;
      },
    };
    const played = playSteps({ ...input, passes }, {
      durations: [], limits: new Map(), wanted: [], counts: new Map(),
    }, null);
    assert.equal(played.type, "played");
    const { timed, movement } = played;
    const { pieces } = movement;
    const strikes = strikesAt(timed).get(HIT) ?? [];
    const hit = strikes.find(({ b }) => b.body === 1);
    assert.ok(hit, JSON.stringify({ strikes, calls, told }));
    const departure = departureOf(timed, pieces, 1, hit.statement, HIT).value;
    const { gains, changed, met } = impactsAt(timed, pieces, strikes).value;
    const pad = gains.find(({ body }) => body === 1);
    const poses = (["left", "right"] as const).map((side) => {
      const { bodies } = acceptStaged(readPose({
        passes, staging: timed.staging, pieces, bodies: [0, 1], second: HIT, side,
      }));
      const arm = bodies.find(({ body }) => body === 0)!;
      return { side, arm: [...arm.rates!], pad: bodies.find(({ body }) => body === 1)!.velocity!.linear };
    });
    const written = writeMovement(timed, movement, { name: null, loose: movement.runs.map(({ run }) => run) });
    assert.ok(written.value, JSON.stringify({ calls, told }));
    const player = acceptStaged(AutoMovieKinematicsMotionPlaying.prepare({ motion: written.value }));
    const sample = player.read({ second: HIT, side: "right", rates: true }).bodies[1]!;
    assert.ok(sample.type === "present" && sample.velocities);
    const detail = JSON.stringify({
      calls, told, met: met.map(({ speed, impulse }) => ({ speed, impulse })),
      departure: departure?.linear, gains, changed: [...changed].map(([body, rates]) => [body, [...rates]]),
      poses, playback: [...sample.velocities.slice(0, 6)], led: movement.led,
      runs: movement.runs.map(({ members, run }) => [members, run.interval]),
    });
    assert.equal(met.length, 1, detail);
    assert.equal(calls.length, 1, detail);
    assert.equal(poses[0]!.pad.z, 0, detail);
    assert.equal(movement.runs.length, 0, detail);
    assert.ok(pad && pad.impulse.z > 0, detail);
    const expected = poses[0]!.pad.z + pad.impulse.z;
    if (wish) assert.ok(Math.abs(expected - 1) <= 0.05, detail);
    for (const [coordinate, rate] of changed.get(0) ?? [])
      assert.ok(Math.abs(poses[1]!.arm[coordinate]! - rate) <= 0.5, detail);
    // Unit mass at its own origin. The impulse is the change in m/s.
    assert.ok(Math.abs(poses[1]!.pad.z - expected) <= 0.001, detail);
    assert.ok(Math.abs(sample.velocities[2]! - expected) <= 0.001, detail);
  },
);

test.each([
  [false, 0, 0, 0],
  [true, 0, 0, 0],
  [false, -0.25, 0, -20],
  [false, 0, -0.5, 0],
] as const)(
  "a later place launches the pad once with a following pass %s, initial speed %d, gravity %d and spin %d",
  (later, initial, gravity, spin) => {
    const incoming = initial + gravity * HIT;
    const outgoing = 2 - gravity / 2;
    const given = blow(1, false, initial, -(initial + incoming) * HIT / 2);
    const end = HIT + 1;
    const at = { ...tip, z: tip.z + 0.07 + 2 };
    const open = { type: "open" } as const;
    const input = timeStaging({
      ...given, gravity: { ...ZERO, z: gravity },
      statements: [
        ...given.statements,
        ...(spin === 0 ? [] : [{
          type: "goal" as const, id: "spin", when: { type: "moment" as const, at: atMoment("hit") },
          aim: { type: "frame" as const, frame: onBody("pad"), in: TRIAL_WORLD,
            hold: { x: open, y: open, z: open, turnX: open, turnY: open, turnZ: open },
            velocity: { angular: { ...ZERO, z: spin } }, turnTolerance: 0.5 },
        }]),
        {
          type: "goal", id: "there", when: { type: "moment", at: atMoment("hit", 1) },
          aim: { type: "frame", frame: onBody("pad"), in: offsetFrom(TRIAL_WORLD, at),
            hold: { turnX: open, turnY: open, turnZ: open } },
        },
        ...(later ? [{
          type: "meeting" as const, id: "after", during: spanOf(atMoment("hit", 0.95)),
          a: { bodies: ["arm"], only: [{ body: "arm", part: "far" }] },
          b: { bodies: ["pad"] }, law: { type: "pass" as const },
        }] : []),
      ],
    });
    const pushes: { second: number; z: number }[][] = [];
    const passes: IPasses = {
      ...input.passes,
      moveMass: (unit, request) => {
        for (const group of request.groups)
          if (group.bodies.includes(1))
            pushes.push(group.phases.flatMap(({ interval, pushes: applied = [] }) =>
              applied.map(({ impulse }) => ({ second: interval.start, z: impulse.z }))));
        return input.passes.moveMass(unit, request);
      },
    };
    const result = playSteps({ ...input, passes }, {
      durations: [], limits: new Map(), wanted: [], counts: new Map(),
    }, null);
    assert.equal(result.type, "played");
    const { timed, movement } = result;
    const strikes = strikesAt(timed).get(HIT) ?? [];
    const hit = strikes.find(({ b }) => b.body === 1);
    assert.ok(hit, JSON.stringify({ strikes, pushes }));
    const departure = departureOf(timed, movement.pieces, 1, hit.statement, HIT).value;
    const impact = impactsAt(timed, movement.pieces, strikes).value;
    const gain = impact.gains.filter(({ body }) => body === 1);
    const written = writeMovement(timed, movement, { name: null, loose: movement.runs.map(({ run }) => run) });
    assert.ok(written.value, JSON.stringify({ pushes, departure, gain }));
    const reader = acceptStaged(AutoMovieKinematicsMotionPlaying.prepare({ motion: written.value }));
    const read = (second: number, side: "left" | "right") => {
      const pad = reader.read({ second, side, rates: true }).bodies[1]!;
      assert.ok(pad.type === "present" && pad.velocities);
      return { z: pad.frames[2]!, rate: pad.velocities[2]!, spin: pad.velocities[5]! };
    };
    const left = read(HIT, "left");
    const right = read(HIT, "right");
    const reached = read(end, "left");
    const detail = JSON.stringify({ later, initial, gravity, spin, incoming, pushes, departure, gain, left, right, reached });
    assert.ok(departure && Math.abs(departure.linear.z - outgoing) <= 0.001, detail);
    assert.equal(impact.met.length, 1, detail);
    assert.equal(gain.length, 1, detail);
    assert.ok(Math.abs(gain[0]!.impulse.z - (outgoing - incoming)) <= 0.001, detail);
    assert.equal(pushes.filter((rows) => rows.length > 0).length, 1, detail);
    assert.ok(pushes.some((rows) => rows.length > 0 && rows.every(({ second }) => second === HIT) &&
      Math.abs(rows.reduce((sum, one) => sum + one.z, 0) - (outgoing - incoming)) <= 0.001), detail);
    if (incoming === 0) assert.equal(left.rate, 0, detail);
    else assert.ok(Math.abs(left.rate - incoming) <= 0.001, detail);
    assert.ok(Math.abs(left.z - (tip.z + 0.07)) <= 0.001, detail);
    assert.ok(Math.abs(right.z - left.z) <= 0.001, detail);
    assert.ok(Math.abs(right.rate - outgoing) <= 0.001, detail);
    assert.ok(Math.abs(reached.z - at.z) <= 0.001, detail);
    assert.ok(Math.abs(reached.rate - (right.rate + gravity)) <= 0.001, detail);
    if (spin !== 0) {
      assert.equal(impact.turnings.get(1)?.z, spin, detail);
      assert.ok(Math.abs(left.spin) <= 0.5, detail);
      assert.ok(Math.abs(right.spin - spin) <= 0.5, detail);
      assert.ok(Math.abs(reached.spin - spin) <= 0.5, detail);
    }
  },
);

test("an incoming flight that misses the world strike keeps neither a push nor a joint correction", () => {
  // The first way holds the pad beside the hand. Its declared velocity alone
  // moves it clear. The final solve must start again without the apparent hit.
  const input = timeStaging(blow(1, false, 0.25));
  const pushes: number[] = [];
  const passes: IPasses = {
    ...input.passes,
    moveMass: (unit, request) => {
      for (const group of request.groups)
        if (group.bodies.includes(1))
          pushes.push(group.phases.reduce((sum, phase) => sum + (phase.pushes?.length ?? 0), 0));
      return input.passes.moveMass(unit, request);
    },
  };
  const result = playSteps({ ...input, passes }, {
    durations: [], limits: new Map(), wanted: [], counts: new Map(),
  }, null);
  assert.equal(result.type, "played");
  const { timed, movement } = result;
  const strikes = strikesAt(timed).get(HIT)!;
  assert.equal(strikes.length, 1);
  assert.equal(strikes[0]!.b.body, 1);
  const answer = impactsAt(timed, movement.pieces, strikes);
  assert.deepEqual(answer.value.met, []);
  assert.deepEqual(answer.value.gains, []);
  assert.equal(answer.value.changed.size, 0);
  assert.equal(pushes.length, 2);
  assert.ok(pushes[0]! > 0);
  assert.equal(pushes[1], 0);
  const written = writeMovement(timed, movement, { name: null, loose: [] });
  assert.ok(written.value);
  const player = acceptStaged(AutoMovieKinematicsMotionPlaying.prepare({ motion: written.value }));
  const rates = (side: "left" | "right") => {
    const [arm, pad] = player.read({ second: HIT, side, rates: true }).bodies;
    assert.ok(arm?.type === "present" && arm.rates && arm.velocities);
    assert.ok(pad?.type === "present" && pad.velocities);
    assert.ok(Math.abs(pad.frames[2]! - (tip.z + 0.07 + 0.25 * HIT)) <= 0.001);
    assert.ok(Math.abs(pad.velocities[2]! - 0.25) <= 0.001);
    assert.equal(arm.rates.length, 2);
    return [...arm.rates, ...arm.velocities];
  };
  const left = rates("left");
  const right = rates("right");
  for (let i = 0; i < left.length; ++i)
    assert.ok(Math.abs(left[i]! - right[i]!) <= 1e-8);
});

import { AutoMovieGeometryMath as M } from "@automovie/geometry";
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
  y: 0.6 + 0.5 * (M.sin(M.radians(10)) + M.sin(M.radians(-60))),
  z: 0.5 * (M.cos(M.radians(10)) + M.cos(M.radians(-60))),
};

/** Two 0.5 m bars meet a one kilogram pad with the rounded cap of the second bar. */
function blow(faster: number, wish: boolean): IAutoMovieStaging {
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
      placeBody("pad", pad, { place: { ...TRIAL_ORIGIN, position: { ...tip, z: tip.z + 0.01 + 0.06 } } }),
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

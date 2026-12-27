import type { IAutoMovieRig, IAutoMovieStagingBody, IAutoMovieStagingStatement } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { readPose } from "../frame-moving/readPose";
import { acceptStaged } from "../test/acceptStaged";
import { evaluateStagedCurve } from "../test/evaluateStagedCurve";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { atMoment } from "../test/trial/atMoment";
import { createReachRig } from "../test/trial/createReachRig";
import { createRowRig } from "../test/trial/createRowRig";
import { goalOnValue } from "../test/trial/goalOnValue";
import { meetAt } from "../test/trial/meetAt";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { offsetFrom } from "../test/trial/offsetFrom";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { timeStaging } from "../test/trial/timeStaging";
import type { IPasses } from "./IPasses";
import { playSteps } from "./playSteps";

/** Only the axes whose values or contacts decide the answer, with no scene or body model. */
function play(bodies: readonly IAutoMovieStagingBody[], statements: readonly IAutoMovieStagingStatement[]) {
  const timed = timeStaging({
    ...TRIAL_SETTING, id: "postures", tolerance: { distance: 0.001, angle: 0.5, time: 0.001 },
    end: atMoment("end"), bodies, statements: [momentAt("begin", 0), momentAt("end", 3.5), ...statements],
  });
  const findings: IPasses.IFinding[] = [];
  const solves: unknown[] = [];
  const approaches: unknown[] = [];
  const passes: IPasses = {
    ...timed.passes, tell: (one) => { findings.push(one); },
    layApproach: (unit, request) => {
      const body = request.from.bodies[0];
      approaches.push({
        unit, start: request.start, value: body?.values[0], rate: body?.rates?.[0],
        targets: request.targets.map(({ second, pose }) => [second, pose.bodies[0]?.values[0]]),
      });
      return timed.passes.layApproach(unit, request);
    },
    solvePose: (unit, request) => {
      const answer = timed.passes.solvePose(unit, request);
      const body = answer.value?.pose.bodies[0];
      solves.push({
        unit, side: request.side, start: request.near.bodies[0]?.values[0], guess: request.guess?.bodies[0]?.values[0],
        solved: body?.values[0], rate: body?.rates?.[0], stop: answer.value?.stopped,
      });
      return answer;
    },
  };
  const answer = playSteps({ ...timed, passes }, { durations: [], limits: new Map(), wanted: [], counts: new Map() }, null);
  assert.ok(answer.type === "played");
  const { checked, held, movement } = answer;
  return {
    misses: [...findings, ...checked.violations, ...held],
    trace(second: number): string {
      const samples = (["left", "right"] as const).map((side) => {
        const { values, rates } = acceptStaged(readPose({
          passes, staging: timed.staging, pieces: movement.pieces, bodies: [0], second, side,
        })).bodies[0]!;
        return { side, angle: values[0], rate: rates?.[0] };
      });
      const corrections = movement.corrections.filter(({ body, interval }) =>
        body === 0 && interval.start <= second && interval.end >= second);
      const beforeStops = movement.made?.beforeStops?.get(0)?.get(0);
      const joints = movement.made?.joints.get(0)?.pieces ?? [];
      const layer = (pieces: typeof movement.pieces) => pieces.flatMap((piece) => {
        if (piece.body !== 0 || piece.interval.start > second || piece.interval.end < second) return [];
        const curve = piece.coordinates[0];
        return [{ interval: piece.interval, value: curve ? evaluateStagedCurve(curve, second)[0] : piece.still[0],
          rate: curve ? evaluateStagedCurve(curve, second, 1)[0] : 0 }];
      });
      return JSON.stringify({ second, samples, intervals: corrections.map(({ interval }) => interval),
        solves, approaches, stated: layer(movement.stated), corrections: layer(corrections), joints: layer(joints),
        beforeStops: beforeStops && evaluateStagedCurve(beforeStops, second),
        stopped: movement.made?.beforeStops?.get(0)?.has(0), violation: checked.violations[0], held: held[0] });
    },
    rate(second: number, side: "left" | "right") {
      const { rates } = acceptStaged(readPose({
        passes, staging: timed.staging, pieces: movement.pieces, bodies: [0], second, side,
      })).bodies[0]!;
      assert.ok(rates);
      return rates[0]!;
    },
    at(second: number, body: number = 0): Float64Array {
      return acceptStaged(readPose({
        passes, staging: timed.staging, pieces: movement.pieces, bodies: [body], second, side: "right",
      })).bodies[0]!.values;
    },
  };
}

const start = atMoment("begin");
const row = createRowRig("post", ["lift", "bend"]);
const arm = placeBody("arm", row, { values: [{ of: "lift", value: 40 }, { of: "bend", value: -80 }] }, true);

test("two hinges approach a hold, stay through it and can omit different intermediate keys", (): void => {
  const held = play([arm], [
    momentAt("arrival", 0.8), momentAt("leaves", 1.5),
    ...["lift", "bend"].map((of, index) => ({
      ...goalOnValue({ id: of, body: "arm", of, axis: "turn", at: atMoment("arrival"), value: index === 0 ? 70 : -30, spread: 0 }),
      when: spanOf(atMoment("arrival"), atMoment("leaves")), approach: { from: start },
    })),
  ]);
  assert.ok(held.at(0.4)[0]! < 69);
  for (const second of [0.8, 1.1, 1.5]) {
    const angles = held.at(second);
    near(angles[0]!, 70, 0.51, "lift");
    near(angles[1]!, -30, 0.21, "bend");
  }
  const sequence = play([arm], [
    momentAt("first", 0.5), momentAt("middle", 0.9), momentAt("last", 1.5),
    {
      type: "keys", id: "turn", body: "arm", pace: { type: "keyed" },
      keys: [
        { at: atMoment("first"), values: [{ of: "lift", value: 50 }, { of: "bend", value: -60 }] },
        { at: atMoment("middle"), values: [{ of: "lift", value: 20 }] },
        { at: atMoment("last"), values: [{ of: "lift", value: 60 }, { of: "bend", value: -120 }] },
      ],
    },
  ]);
  for (const [second, angle] of [[0.5, 50], [0.9, 20], [1.5, 60]] as const)
    near(sequence.at(second)[0]!, angle, 0.51, "lift through the keys");
  const bend = sequence.at(0.9)[1]!;
  assert.ok(bend < -65 && bend > -115, `intermediate angle ${bend}`);
});

test("a machine hinge holds from its eased arrival to the end", (): void => {
  const machine = placeBody("machine", createRowRig("machine", ["stick"]), { values: [{ of: "stick", value: -60 }] }, true);
  const held = play([machine], [momentAt("arrival", 2.5), {
    ...goalOnValue({ id: "move", body: "machine", of: "stick", axis: "turn", at: atMoment("arrival"), value: -68, spread: 0 }),
    when: spanOf(atMoment("arrival")), approach: { from: start, pace: { type: "eased" } },
  }]);
  for (const second of [2.5, 3, 3.5]) near(held.at(second)[0]!, -68, 0.51, "stick");
});

/** A single joint limited to negative angles, initially bent to -80 degrees. */
const elbow = (): IAutoMovieStagingBody => {
  const single = createRowRig("elbow", ["bend"]);
  const rig: IAutoMovieRig = { ...single, joints: single.joints!.map((joint) => {
    assert.ok(joint.motion.type === "axes");
    return { ...joint, motion: { ...joint.motion, axes: joint.motion.axes.map((axis) => ({
      ...axis, range: { least: -160, most: -5 }, rest: -80,
    })) } };
  }) };
  return placeBody("elbow", rig, {}, true);
};

test.each(["hold", "key", "table"])("an unreachable %s reports a miss and stays inside the joint stops", (kind): void => {
  const at = atMoment("arrival");
  const drive = kind === "table";
  const played = play(drive ? [elbow(), arm] : [elbow()], [
    momentAt("arrival", 0.5), momentAt("leaves", 0.8),
    kind === "hold" ? {
      ...goalOnValue({ id: "reach", body: "elbow", of: "bend", axis: "turn", at, value: 40, spread: 0 }),
      when: spanOf(at, atMoment("leaves")), approach: { from: start },
    } : {
      type: "keys", id: "move", body: drive ? "arm" : "elbow", pace: { type: "keyed" },
      keys: [{ at, values: [drive ? { of: "lift", value: 60 } : { of: "bend", value: 40 }] }],
    },
    ...(drive ? [{
      type: "coupling", id: "follows", during: spanOf(start, atMoment("leaves")),
      tie: {
        type: "table", leader: { type: "coordinate", coordinate: { body: "arm", of: "lift" } },
        follower: { type: "coordinate", coordinate: { body: "elbow", of: "bend" } },
        rows: [{ leader: 40, follower: -80 }, { leader: 60, follower: 30 }],
      },
    } as const] : []),
  ]);
  assert.ok(played.misses.length > 0);
  const value = played.at(0.65)[0]!;
  const within = value >= -160 && value <= -5;
  assert.ok(within, within ? undefined : `elbow at ${value} ${[0.5, 0.65, 0.8].map(played.trace).join(" ")}`);
  if (kind === "hold") near(value, -5, 0.51, "nearest bend");
  const held = drive ? [0.5, 0.55, 0.65] : [0.5, 0.55, 0.65, 0.75, 0.8];
  for (const second of held) {
    assert.equal(played.at(second)[0], -5, "the solved stop is held exactly");
    assert.equal(Math.abs(played.rate(second, "right")), 0);
    if (second > 0.5) assert.equal(Math.abs(played.rate(second, "left")), 0);
  }
});

test("a finite table follows the keyed joint and an omitted table leaves its namesake at rest", (): void => {
  const other = placeBody("other", createRowRig("other", ["lift"]), { values: [{ of: "lift", value: 40 }] }, true);
  for (const active of [false, true]) {
    const played = play([arm, other], [
      momentAt("arrival", 0.5), momentAt("release", 1),
      { type: "keys", id: "raises", body: "arm", pace: { type: "keyed" }, keys: [{ at: atMoment("arrival"), values: [{ of: "lift", value: 60 }] }] },
      ...(active ? [{
        type: "coupling", id: "follow", during: spanOf(start, atMoment("release")),
        tie: {
          type: "table", leader: { type: "coordinate", coordinate: { body: "arm", of: "lift" } },
          follower: { type: "coordinate", coordinate: { body: "other", of: "lift" } },
          rows: [{ leader: 0, follower: 0 }, { leader: 90, follower: 90 }],
        },
      } as const] : []),
    ]);
    near(played.at(0.5)[0]!, 60, 0.51, "leader");
    near(played.at(0.5, 1)[0]!, active ? 60 : 40, 0.51, "follower");
  }
});

const pair = createRowRig("twin", ["left", "right"]);
const twin: IAutoMovieRig = {
  ...pair,
  joints: pair.joints!.map((one) => {
    assert.ok(one.motion.type === "axes");
    return {
      ...one, parent: "root",
      motion: { ...one.motion, axes: one.motion.axes.map((axis) => ({ ...axis, direction: { x: 0, y: 1, z: 0 } })) },
    };
  }),
  symmetries: [{
    id: "mirror", map: { type: "mirror", point: TRIAL_ORIGIN.position, normal: { x: 1, y: 0, z: 0 } },
    parts: ["", "Link"].flatMap((end) => [
      { from: `left${end}`, to: `right${end}` }, { from: `right${end}`, to: `left${end}` },
    ]),
    values: ["left", "right"].map((of) => ({ coordinate: { of }, factor: -1, offset: 0 })),
  }],
};

test("a mirrored key and the stronger direct key act on different hinges", (): void => {
  const played = play([placeBody("bars", twin, {}, true)], [
    momentAt("target", 0.6),
    {
      type: "keys", id: "weaker", body: "bars", pace: { type: "keyed" }, symmetry: "mirror", rank: 1200, tolerance: { angle: 1 },
      keys: [{ at: atMoment("target"), values: [{ of: "left", value: 30 }] }],
    },
    {
      type: "keys", id: "stronger", body: "bars", pace: { type: "keyed" }, rank: 900,
      keys: [{ at: atMoment("target"), values: [{ of: "left", value: 15 }] }],
    },
  ]);
  const angles = played.at(0.6);
  near(angles[0]!, 15, 0.6, "direct");
  near(angles[1]!, -30, 1.1, "mirror");
});

/** The two sides of a repeated bend and the peak between them. */
function rhythm(body: string, of: string, peak: number, last: number, mirror: boolean = false): IAutoMovieStagingStatement {
  const from = { type: "edge", statement: "repeat", side: "begin" } as const;
  const to = { type: "edge", statement: "repeat", side: "end" } as const;
  return {
    type: "cycle", id: "repeat", from: start, period: { least: 0.8, most: 0.8 }, until: { type: "passes", count: 3 },
    members: (mirror ? [0, 0.5] : [0]).map((phase, index) => ({
      phase, ...(phase === 0 ? {} : { symmetries: [{ body, symmetry: "mirror" }] }),
      statements: [{
        type: "base", id: `voice${index}`, body, pace: { type: "keyed" }, during: spanOf(from, to),
        keys: [
          { at: from, values: [{ of, value: 0 }] },
          { at: { type: "between", from, to, share: 0.5 }, values: [{ of, value: peak }] },
          { at: to, values: [{ of, value: last }] },
        ],
      }],
    })),
  };
}

test("three phased passes keep their peaks, and an unjoined seam is reported", (): void => {
  const bars = placeBody("bars", twin, {}, true);
  const played = play([bars], [rhythm("bars", "left", 20, 0, true)]);
  for (const pass of [0, 1, 2]) {
    near(played.at(0.8 * pass + 0.4)[0]!, 20, 0.01, "first voice");
    near(played.at(0.8 * pass + 0.8)[1]!, -20, 0.6, "later voice");
    near(played.at(0.8 * pass + 0.2)[0]!, played.at(0.2)[0]!, 0.5, "same part of a pass");
  }
  assert.ok(play([bars], [rhythm("bars", "left", 20, 30)]).misses.length > 0);
});

test.each(["rhythm", "wave"])("a held tip keeps its place through a %s", (kind): void => {
  const post = placeBody("post", createReachRig("arm", ["y"], 0.5, 0), {}, true);
  const open = { type: "open" } as const;
  const played = play([post], [
    momentAt("touch", 0.4), momentAt("release", 1.6),
    meetAt("hold", spanOf(atMoment("touch")), offsetFrom(TRIAL_WORLD, { x: 0, y: 0, z: 0.5 }), onBody("post", "tip"),
      { hold: { turnX: open, turnY: open, turnZ: open } }),
    kind === "rhythm" ? rhythm("post", "h0", 25, 0) : {
      type: "addition", id: "shake", ramp: 0.1, during: spanOf(atMoment("touch"), atMoment("release")),
      on: [{ type: "coordinate", coordinate: { body: "post", of: "h0" }, factor: 15 }],
      law: { type: "wave", period: 0.6, sines: [{ amplitude: 1, phase: 0 }] },
    },
  ]);
  for (const second of [0.6, 0.8, 0.9, 1.2, 1.6])
    near(played.at(second)[0]!, 0, 0.1, `under 1 mm of travel at a radius of 0.5 m ${played.trace(second)}`);
});

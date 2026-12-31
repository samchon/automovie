import type {
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedFrameDerived,
  IAutoMovieResolvedPose,
  IAutoMovieStagedMotion,
  IAutoMovieStagingResult,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsFramePlaying } from "../../services/AutoMovieKinematicsFramePlaying";
import { keptFrames } from "../frame-moving/keptFrames";
import { placeStarts } from "../frame-moving/placeStarts";
import { delayClock } from "../frame-reading/delayClock";
import { createContext } from "../motion-measuring/createContext";
import { prepareFramePlayer } from "../motion-measuring/prepareFramePlayer";
import { acceptStaged } from "../test/acceptStaged";
import { bindPasses } from "../test/bindPasses";
import { playStated } from "../test/playStated";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { createBlockRig } from "../test/trial/createBlockRig";
import { onBody } from "../test/trial/onBody";
import { followFrames } from "./followFrames";

const rig = createBlockRig({ id: "block", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, sites: [] });

function link(body: number): IAutoMovieResolvedFrame {
  return { type: "fixed", body, link: 0, site: -1, transform: TRIAL_ORIGIN };
}

test("a delayed reversal reads the named second from both sides in all three readers", () => {
  const played = playStated({
    end: 1, instants: { turns: 0.1 }, statements: [],
    bodies: [{ id: "cart", rig, place: {
      kind: "place", width: 3, times: Float64Array.of(0, 0.1, 1),
      coefficients: Float64Array.of(
        0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
        0.1, -1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
      ),
    } }],
  });
  const rule = { type: "delayed", frame: onBody("cart"), seconds: 0.2 } as const;
  const frames: IAutoMovieResolvedFrame[] = [{
    type: "derived", rule, of: [link(0)], moment: -1,
    bodies: new Int32Array(), statements: new Int32Array(),
  }];
  const direct = acceptStaged(AutoMovieKinematicsFramePlaying.prepare({
    motion: played.motion, frames: [rule], tolerance: 0.001,
  }));
  const measured = prepareFramePlayer(createContext(played, null), frames);
  const timed = { ...played, passes: bindPasses() };
  const start = placeStarts(timed);
  assert.ok(start.success);
  for (const side of ["right", "left", "right"] as const) {
    const expected = side === "right" ? -1 : 1;
    const [read] = direct.read({ second: 0.3, side });
    assert.equal(read?.velocity.linear.x, expected);
    const placed = measured.place(frames, 0.3, side);
    assert.ok(!("type" in placed));
    assert.equal(placed[0]?.velocity?.linear.x, expected);
    const kept = acceptStaged(keptFrames(timed, frames, 0.3, side, (second, facing): IAutoMovieStagingResult<IAutoMovieResolvedPose> => {
      assert.deepEqual([second, facing], [0.1, side]);
      return { success: true, value: { bodies: start.value.bodies.map((body) => ({
        ...body, velocity: { ...body.velocity!, linear: { x: expected, y: 0, z: 0 } },
      })) } };
    }));
    assert.equal(kept[0]?.velocity?.linear.x, expected);
  }
  const ago = 0.3 - 0.2;
  const adjacent = delayClock({
    events: [], instants: [0.1, 0.1 + Number.EPSILON].map((second) => ({ ...played.motion.instants[0]!, second })),
  });
  assert.equal(adjacent(0.3, ago), ago);
  assert.equal(adjacent(0.3, 0.1 + Number.EPSILON), 0.1 + Number.EPSILON);

  // followFrames prepares delayClock only when a delayed frame is demanded, before the first read, with zero rebuilds.
  let instantReads = 0;
  let eventReads = 0;
  const countedMotion: IAutoMovieStagedMotion = {
    ...played.motion,
    get instants() {
      ++instantReads;
      return played.motion.instants;
    },
    get events() {
      ++eventReads;
      return played.motion.events;
    },
  };
  const plainRead = followFrames("frames", countedMotion, [link(0)], Array.from(played.schedule.seconds), [[0]], 0.001, []);
  assert.equal(instantReads, 0);
  assert.equal(eventReads, 0);
  plainRead(0.3, "right");
  plainRead(0.3, "left");
  assert.equal(instantReads, 0);
  assert.equal(eventReads, 0);

  const delayedRead = followFrames("frames", countedMotion, frames, Array.from(played.schedule.seconds), [[0]], 0.001, []);
  assert.equal(instantReads, 1);
  assert.equal(eventReads, 1);
  for (let i = 0; i < 8; ++i) {
    const side = i % 2 === 0 ? "right" : "left";
    const [out] = delayedRead(0.3, side);
    assert.equal(out?.velocity.linear.x, side === "right" ? -1 : 1);
  }
  assert.equal(instantReads, 1);
  assert.equal(eventReads, 1);
});

test("a group of held frames prepares its links once and leaves a missing neighbour alone", () => {
  const { motion } = playStated({
    end: 1, statements: [],
    bodies: [{ id: "cart", rig, place: [[0, 1], 0, 0] }, { id: "later", rig }],
  });
  for (const size of [0, 16, 32]) {
    let visits = 0;
    const later = { start: 0.5, end: 1 };
    const counted: IAutoMovieStagedMotion = {
      ...motion,
      get curves() { ++visits; return motion.curves; },
      orders: [
        { interval: { start: 0, end: later.start }, bodies: Int32Array.of(0) },
        { interval: later, bodies: Int32Array.of(0, 1) },
      ],
      bodies: motion.bodies.map((body, i) => i === 0 ? {
        ...body, start: { root: { ...TRIAL_ORIGIN, position: { x: -1, y: 0, z: 0 } }, values: new Float64Array() },
      } : { ...body, exists: [later], placements: [{ ...body.placements[0]!, interval: later }] }),
    };
    const held = Array.from({ length: size }, (_, i): IAutoMovieResolvedFrameDerived => ({
      type: "derived", moment: i, bodies: new Int32Array(), statements: new Int32Array(),
      rule: { type: "held", frame: onBody("cart"), at: { type: "instant", id: `copy${i}` } },
      of: [link(0)],
    }));
    const read = followFrames("frames", counted, held, held.map(() => 0), held.map((_, i) => [i]), 0.001, []);
    const prepared = visits;
    if (!size) assert.equal(prepared, 0);
    else assert.ok(prepared > 0 && prepared < 16);
    for (const at of [1, 0.5, 0]) {
      const answers = read(at, "right");
      assert.equal(answers.length, size);
      for (const answer of answers) {
        assert.equal(answer?.at.position.x, -1);
        assert.equal(answer?.velocity.linear.x, 0);
      }
    }
    assert.equal(visits, prepared);
    if (size) {
      const frames = [...held, link(1), link(0)];
      const mixed = followFrames("frames", counted, frames, held.map(() => 0), frames.map((_, i) => [i]), 0.001, []);
      for (const side of ["right", "left", "right"] as const) {
        const values = mixed(later.start, side);
        assert.equal(values[size] === null, side === "left");
        assert.equal(values[size + 1]?.at.position.x, later.start);
        assert.equal(values[0]?.at.position.x, -1);
      }
      for (const second of [0.75, 0.25, 0.75]) {
        const values = mixed(second, "right");
        assert.equal(values[size] === null, second < 0.5);
        assert.equal(values[size + 1]?.at.position.x, second);
        assert.equal(values[0]?.at.position.x, -1);
      }
    }
  }
});

test("a hold sees a new start and the old side of a neighbour at the same moment", () => {
  const played = playStated({
    end: 2, instants: { joins: 1 }, statements: [],
    bodies: [{ id: "enters", rig, place: [8, 0, 0] }, { id: "moves", rig, place: {
      kind: "place", width: 3, times: Float64Array.of(0, 1, 2),
      coefficients: Float64Array.of(
        0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
        4, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
      ),
    } }],
  });
  const moment = played.schedule.seconds.indexOf(1);
  assert.ok(moment >= 0);
  const hold = (frame: IAutoMovieResolvedFrame): IAutoMovieResolvedFrameDerived => ({
    type: "derived", moment, bodies: new Int32Array(), statements: new Int32Array(), of: [frame],
    rule: { type: "held", frame: onBody("enters"), at: { type: "instant", id: "joins" } },
  });
  const between = (...of: IAutoMovieResolvedFrame[]): IAutoMovieResolvedFrameDerived => ({
    type: "derived", moment: -1, bodies: new Int32Array(), statements: new Int32Array(), of,
    rule: { type: "between", members: ["enters", "moves"].map((name) => ({ frame: onBody(name), weight: 1 })) },
  });
  const frames = [
    hold(between(link(0), link(1))), hold(between(link(1), link(0))),
    between(hold(link(0)), hold(link(1))), hold(hold(between(link(0), link(1)))),
  ];
  for (const until of [1, 2]) {
    const motion: IAutoMovieStagedMotion = {
      ...played.motion,
      orders: [
        { interval: { start: 0, end: 1 }, bodies: Int32Array.of(1) },
        { interval: { start: 1, end: 2 }, bodies: until === 1 ? Int32Array.of(0) : Int32Array.of(0, 1) },
      ],
      bodies: played.motion.bodies.map((body, i) => {
        const interval = i === 0 ? { start: 1, end: 2 } : { start: 0, end: until };
        return {
          ...body, exists: [interval], placements: [{ ...body.placements[0]!, interval }],
          ...(i === 0 ? { start: { root: { ...TRIAL_ORIGIN, position: { x: 2, y: 0, z: 0 } }, values: new Float64Array() } } : {}),
        };
      }),
    };
    const read = followFrames("frames", motion, frames, Array.from(played.schedule.seconds), frames.map((_, i) => [i]), 0.001, []);
    const measured = prepareFramePlayer(createContext({ ...played, motion }, null), frames);
    for (const side of ["left", "right"] as const) {
      const wanted = [1, 1, 1, 1];
      assert.deepEqual(read(1.5, side).map((frame) => frame?.at.position.x), wanted);
      const placed = measured.place(frames, 1.5, side);
      assert.ok(!("type" in placed));
      assert.deepEqual(placed.map((frame) => frame.at.position.x), wanted);
    }
  }
});

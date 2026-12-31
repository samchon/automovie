import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  IAutoMovieResolvedStaging,
  IAutoMovieRigLoose,
  IAutoMovieStagedState,
  IAutoMovieStaging,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieKinematicsMotionPlaying } from "../../services/AutoMovieKinematicsMotionPlaying";
import { AutoMovieKinematicsStagingPlaying } from "../../services/AutoMovieKinematicsStagingPlaying";
import { acceptStaged } from "../test/acceptStaged";
import { bindPasses } from "../test/bindPasses";
import { playInLegs } from "../test/playInLegs";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createDrive } from "../test/trial/createDrive";
import { createReachRig } from "../test/trial/createReachRig";
import { goalOnValue } from "../test/trial/goalOnValue";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { placeBody } from "../test/trial/placeBody";
import { withTimed } from "../test/trial/withTimed";
import { continueStaging } from "./continueStaging";

/** A cord of one point. */
const LINE: IAutoMovieRigLoose = {
  type: "cord", id: "line", material: "surface", closed: false, radius: 0.01, density: 0.2, stretch: null, bend: 0, twist: 0, damping: 0.5,
  rest: Float64Array.of(0, -0.5, 0), fixed: [],
};

/** A state in which the box moves 2 m beside the begin, and nothing else exists. */
const stateOf = ({ bodies }: IAutoMovieResolvedStaging): IAutoMovieStagedState => ({
  bodies: bodies.map(({ id, rig }): IAutoMovieStagedState.IBody => ({
    id, rig, held: null,
    sample: id === "box"
      ? {
          type: "present", frames: Float64Array.of(3, 1, 0, 0, 0, 0, 1), velocities: Float64Array.of(1, 0, 0, 0, 90, 0),
          values: new Float64Array(rig.coordinates.length), rates: new Float64Array(rig.coordinates.length),
          loose: [], looseSpeeds: [], cells: [],
        }
      : { type: "absent" },
  })),
  relations: [],
});
/** The path places the cart, the previous motion places the box and the crate has a start. */
const open = (): IAutoMovieStaging => {
  const drive: IAutoMovieStaging = createDrive([]);
  return { ...drive, bodies: drive.bodies.map(({ start, ...body }) => body.id === "crate" ? { ...body, start } : body) };
};
const readOf = (staging: IAutoMovieStaging, work: (staging: IAutoMovieResolvedStaging) => void): void => {
  const earlier = withTimed(createDrive([]), (timed) => stateOf(timed.staging));
  withTimed(staging, (timed) => work(timed.staging), earlier);
};

test("Keep earlier motion unchanged when extending only the idle tail through public playback", () => {
  const passes = bindPasses();
  let solves = 0;
  const play = (end: number, before?: AutoMovieKinematicsStagingPlaying.IPlayed) => {
    const played = acceptStaged(AutoMovieKinematicsStagingPlaying.play({
      passes: { ...passes, solvePose: (...args) => { ++solves; return passes.solvePose(...args); } },
      continues: null, ...(before && { before }),
      rig: () => { throw new Error("The arm is declared in place."); },
      staging: {
        ...TRIAL_SETTING, id: "bend", end: atMoment("end"),
        bodies: [placeBody("elbow", createReachRig("elbow", ["y"], 0.5, 0), {}, true)],
        statements: [
          momentAt("start", 0), momentAt("goal", 1), momentAt("end", end),
          goalOnValue({ id: "bend", at: atMoment("goal"), body: "elbow", of: "h0", axis: "turn", value: 40, spread: 0 }),
        ],
      },
    }));
    assert.deepEqual(played.findings, []);
    assert.equal(played.motion.interval.end, end);
    return played;
  };
  const short = play(1.25);
  const extended = play(3, short);
  const editions = [short, extended, play(3), play(1.25, extended)];
  const knots = new Set([0, 1, 1.25]);
  for (const { motion } of editions)
    for (const curve of motion.curves)
      for (const time of curve.times) if (time > 0 && time < 1.25) knots.add(time);
  const beforeReads = solves;
  const readers = editions.map(({ motion }) => acceptStaged(AutoMovieKinematicsMotionPlaying.prepare({ motion })));
  for (const second of [...knots].sort((a, b) => b - a)) {
    for (const side of ["left", "right"] as const) {
      if ((second === 0 && side === "left") || (second === 1.25 && side === "right")) continue;
      const samples = readers.map((reader) => {
        const body = reader.read({ second, side, rates: true }).bodies[0];
        assert.ok(body?.type === "present" && body.rates);
        return [body.values[0]!, body.rates[0]!] as const;
      });
      // Values and tangents at both ends determine the entire cubic between adjacent knots.
      const [value, rate] = samples[0]!;
      for (const [angle, speed] of samples.slice(1)) {
        near(angle, value, 1e-9, `angle at ${second} ${side}`);
        near(speed, rate, 1e-9, `rate at ${second} ${side}`);
      }
      if (second >= 1) {
        near(value, 40, TRIAL_SETTING.tolerance.angle, "held goal");
        near(rate, 0, 1e-9, "idle joint");
      }
    }
  }
  assert.equal(solves, beforeReads);
});

test("Keep earlier motion unchanged when extending only the idle tail", () => {
  const arm = placeBody("arm", createReachRig("arm", ["y"], 0.5, 0), {}, true);
  const before = (end: number) => {
    const { played } = playInLegs({
      ...TRIAL_SETTING, id: "turn", end: atMoment("end"), bodies: [arm],
      statements: [
        momentAt("start", 0), momentAt("target", 1), momentAt("end", end),
        goalOnValue({ id: "reach", at: atMoment("target"), body: "arm", of: "h0", axis: "turn", value: 40, spread: 0 }),
      ],
    });
    return Array.from({ length: 33 }, (_, i) => {
      const second = i / 32;
      const piece = played.movement.pieces.find(({ body, interval }) =>
        body === 0 && (i === 0 ? interval.start === 0 && interval.end > 0
          : interval.start < second && second <= interval.end));
      const curve = piece?.coordinates[0];
      assert.ok(curve);
      const value = new Float64Array(1);
      const rate = new Float64Array(1);
      AutoMovieGeometryCubicPieceOperations.readStagedCurve(curve, second, i === 0 ? "right" : "left", value, rate, 0);
      return [value[0]!, rate[0]!] as const;
    });
  };
  const short = before(1.25);
  near(short[32]![0], 40, 0.06, "the authored goal");
  assert.ok(short.some(([, rate]) => rate > 0));
  const long = before(3);
  for (const [i, [value, rate]] of short.entries()) {
    near(long[i]![0], value, 1e-9, "value at " + i / 32);
    near(long[i]![1], rate, 1e-9, "rate at " + i / 32);
  }
});

describe("A staging that goes on from an earlier motion", (): void => {
  test("matches each earlier body once even in reverse order", (): void => {
    readOf(open(), (staging) => {
      const box = staging.bodies.find(({ id }) => id === "box")!;
      const before = stateOf(staging).bodies.find(({ id }) => id === "box")!;
      const counts = [8, 16].map((count) => {
        let reads = 0;
        const bodies = Array.from({ length: count }, (_, index) => ({ ...box, id: "box" + index }));
        const next = continueStaging({ ...staging, bodies }, {
          relations: [],
          bodies: bodies.map(({ id }) => ({ ...before, get id() { ++reads; return id; } })).reverse(),
        });
        assert.ok(next.bodies.every(({ start }) => start?.place.position.x === 3));
        return reads;
      });
      assert.deepEqual(counts, [8, 16]);
    });
  });

  test("a body without a start begins where it was, with the speeds that it had", (): void => {
    readOf(open(), (staging) => {
      const { bodies } = continueStaging(staging, stateOf(staging));
      const { start } = bodies.find(({ id }) => id === "box")!;
      assert.ok(start?.in.type === "fixed" && start.in.body === -1 && start.velocity !== null);
      near(start.place.position.x, 3, 0, "its place");
      assert.deepEqual(start.velocity, { linear: { x: 1, y: 0, z: 0 }, angular: { x: 0, y: 90, z: 0 } });
      // One that did not exist there gets nothing.
      assert.equal(bodies.find(({ id }) => id === "cart")!.start, null);
    });
  });

  test("a body takes its loose parts over as they were, and one without any gets none", (): void => {
    readOf(open(), (staging) => {
      const loose = {
        loose: [Float32Array.of(3, 0.5, 0)],
        looseSpeeds: [Float32Array.of(0, 0, 2)],
        cells: [null],
        rest: [Float64Array.of(0, -0.6, 0)],
        memory: [{ format: "automovie.loose.v1", data: Float64Array.of(7) }],
      };
      const corded: IAutoMovieResolvedStaging = {
        ...staging,
        bodies: staging.bodies.map((body) => body.id !== "box" ? body : { ...body, rig: { ...body.rig, rig: { ...body.rig.rig, loose: [LINE] } } }),
      };
      const state: IAutoMovieStagedState = stateOf(corded);
      const moved: IAutoMovieStagedState = {
        ...state, bodies: state.bodies.map((body) => body.sample.type === "present" ? { ...body, sample: { ...body.sample, ...loose } } : body),
      };
      const next: IAutoMovieResolvedStaging = continueStaging(corded, moved);
      const box: number = next.bodies.findIndex(({ id }) => id === "box");
      assert.deepEqual(next.bodies[box]!.start!.loose, loose);
      assert.equal(continueStaging(staging, stateOf(staging)).bodies.find(({ id }) => id === "box")!.start!.loose, undefined);
    });
  });

  test("a stated start counts, and so does another rig", (): void => {
    readOf(createDrive([]), (staging) => assert.equal(continueStaging(staging, stateOf(staging)), staging));
    readOf(open(), (staging) => {
      const state: IAutoMovieStagedState = stateOf(staging);
      const other: IAutoMovieStagedState = { ...state, bodies: state.bodies.map((body) => ({ ...body, rig: { ...body.rig, digest: "another" } })) };
      assert.equal(continueStaging(staging, other), staging);
    });
  });

  test("without an earlier motion nothing changes", (): void => {
    readOf(open(), (staging) => assert.equal(continueStaging(staging, null), staging));
  });
});

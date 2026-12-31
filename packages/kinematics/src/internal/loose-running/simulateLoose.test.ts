import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
  IAutoMovieRig,
  IAutoMovieStagedLoose,
  IAutoMovieStagingBody,
  IAutoMovieStagingResult,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieKinematicsLooseStopping } from "../../services/AutoMovieKinematicsLooseStopping";
import { standCurve } from "../curve-writing/standCurve";
import { findingsOf } from "../finding-placing/findingsOf";
import { stagingFinding } from "../finding-placing/stagingFinding";
import type { ITimed } from "../leg-solving/ITimed";
import { layBase } from "../root-carrying/layBase";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { withTimed } from "../test/trial/withTimed";
import type { ILooseRequest } from "./ILooseRequest";
import type { ILooseRun } from "./ILooseRun";
import { beginStates } from "./beginStates";
import { looseKey } from "./looseKey";
import { playRuns } from "./playRuns";
import { simulateLoose } from "./simulateLoose";

const G: number = -TRIAL_SETTING.gravity.y;
const LIFE = { start: 0, end: 1 };
const BLOCK: IAutoMovieRig = createBlockRig({ id: "block", half: { x: 0.05, y: 0.05, z: 0.05 }, mass: 2, sites: [] });
const HANGER: IAutoMovieRig = {
  ...BLOCK,
  loose: [{
    type: "cord", id: "line", material: "surface", closed: false, radius: 0.01, density: 0.2, stretch: null, bend: 0, twist: 0, damping: 0.5,
    rest: Float64Array.of(0, -0.1, 0, 0, -0.6, 0, 0, -1.1, 0), fixed: [{ link: "blockBody", points: Uint32Array.of(0) }],
  }],
};

/** Work on one body, which stands as a leader or is let go at the begin. */
function run<Value>(body: IAutoMovieStagingBody, work: (timed: ITimed, pieces: readonly IAutoMovieResolvedPieces[], request: ILooseRequest) => Value): Value {
  const staging = { ...TRIAL_SETTING, id: "runs", end: atMoment("end"), bodies: [body], statements: [momentAt("begin", 0), momentAt("cut", 0.5), momentAt("end", 1)] };
  return withTimed(staging, (timed) => {
    const isFree: boolean = body.fixed !== true;
    const { x, y, z } = body.start!.place.position;
    const { from, to } = timed.staging.bodies[0]!;
    const pieces: readonly IAutoMovieResolvedPieces[] = isFree ? [] : [{
      body: 0, interval: LIFE, holder: -1, place: standCurve("place", [x, y, z], LIFE), attitude: standCurve("attitude", [0, 0, 0, 1], LIFE), coordinates: [], still: new Float64Array(0),
    }];
    return work(timed, pieces, {
      members: [{ part: { body: 0, link: null, loose: isFree ? null : 0 }, from, to }], leaders: Int32Array.from(isFree ? [] : [0]), readers: new Int32Array(0), from, to,
    });
  });
}
function valueOf(answer: IAutoMovieStagingResult<ILooseRun, ILooseRun>): ILooseRun {
  assert.ok(answer.success, answer.success ? "" : JSON.stringify(answer.errors.map(({ kind, reason }) => ({ kind, reason }))));
  return answer.value;
}
function heightAt({ pieces }: ILooseRun, second: number): number {
  const out: Float64Array = new Float64Array(3);
  AutoMovieGeometryCubicPieceOperations.readStagedCurve(pieces[0]!.place!, second, "left", out);
  return out[1]!;
}

describe("Loose things over a time", (): void => {
  const { distance } = TRIAL_SETTING.tolerance;

  test("a cord that hangs stays where it hangs, whether it is simulated or only follows", (): void => {
    for (const simulates of [["line"], []]) {
      const cord = run({ ...placeBody("post", HANGER, {}, true), simulates }, (timed, pieces, request) => valueOf(simulateLoose(timed, { pieces }, request, 1, null)));
      assert.deepEqual(cord.simulated, simulates.length
        ? [{ body: 0, part: "line", interval: LIFE }]
        : undefined);
      assert.deepEqual([cord.interval, cord.pieces.length, cord.loose.length, cord.events.length], [LIFE, 0, 1, 0]);
      for (const { places, points } of cord.loose[0]!.parts)
        for (let at: number = 0; at < places.length; at += 3 * points)
          [0, -0.1, 0, 0, -0.6, 0, 0, -1.1, 0].forEach((expected, number) => near(places[at + number]!, expected, distance, `number ${number}`));
      if (simulates.length === 0) assert.deepEqual(cord.loads, []);
    }
  });

  test("a step continues the last matching cord at the cut and reads no earlier membership", (): void => {
    run({ ...placeBody("post", HANGER, {}, true), simulates: ["line"] }, (timed, pieces, request) => {
      const first = valueOf(simulateLoose(timed, { pieces }, request, 0.5, null));
      const key = looseKey(timed.staging, request);
      const from = timed.schedule.seconds.indexOf(0.5);
      assert.ok(from > 0);
      const second: ITimed = {
        ...timed, requests: [request],
        steps: [{ after: new Int32Array(0), stretches: [], runs: [{ request: 0, from, to: request.to }] }],
      };
      const base = layBase(second);
      assert.ok(base.success);
      for (const length of [32, 64]) {
        const visited: number[] = [];
        const continued: number[] = [];
        const runs = Array.from({ length }, (_, index) => ({
          get members(): string {
            visited.push(index);
            return index === length - 1 ? "another cord" : key;
          },
          run: {
            ...first,
            interval: index === length - 2 ? { start: 0, end: 0.5 - Number.EPSILON } : first.interval,
            get fits(): string {
              continued.push(index);
              return first.fits;
            },
          },
        }));
        const played = playRuns(second, {
          ...base.value, led: [], corrections: [], masses: [], runs,
        }, 0, null);
        assert.deepEqual(visited, [length - 1, length - 2, length - 3]);
        assert.deepEqual(continued, [length - 3]);
        assert.equal(played.runs.length, length + 1);
        const last = played.runs[length]!.run;
        assert.equal(last.findings, undefined);
        assert.deepEqual(last.simulated, [{ body: 0, part: "line", interval: { start: 0.5, end: 1 } }]);
        near(last.loose[0]!.parts[0]!.places[7]!, -1.1, distance, "hanging tip at the join");
      }
    });
  });

  test("only returned simulation states count, even on a warning or partial result", (): void => {
    run({ ...placeBody("post", HANGER, {}, true), simulates: ["line"] }, (timed, pieces, request) => {
      const interval = { start: 0, end: 0.5 };
      const error = stagingFinding({
        kind: "undecided", segments: [], value: 1, expected: "A decision", reason: "No decision", fix: "Resolve it.",
      });
      for (const outcome of ["warning", "partial", "empty"]) {
        const counted: ITimed = { ...timed, passes: {
          ...timed.passes,
          followLoose: () => assert.fail("The cord was selected for simulation."),
          simulateLoose: (unit, props) => {
            const result = timed.passes.simulateLoose(unit, props);
            assert.ok(result.success);
            const located = {
              ...error,
              producer: "AutoMoviePhysicsLooseSimulation.simulate",
              segments: ["bodies", 0, "loose", 0] as const,
            };
            if (outcome === "warning")
              return { ...result, warnings: [{ ...located, severity: "warning", kind: "missing" }] };
            const value = outcome === "partial" ? result.value : { ...result.value, end: [], loose: [] };
            return { success: false, value, errors: [located] };
          },
        } };
        const answer = simulateLoose(counted, { pieces }, request, interval.end, null);
        assert.equal(answer.success, outcome === "warning");
        assert.deepEqual(answer.value.simulated, outcome === "empty" ? undefined : [{ body: 0, part: "line", interval }]);
        const found = findingsOf(answer);
        assert.deepEqual(found.map(({ severity }) => severity), [outcome === "warning" ? "warning" : "error"]);
        assert.deepEqual(found[0]!.segments, ["bodies", 0]);
        assert.equal(found[0]!.causes?.length, 1);
        assert.deepEqual(found[0]!.causes![0]!.segments, ["bodies", 0, "loose", 0]);
        assert.equal(found[0]!.causes![0]!.producer, "AutoMoviePhysicsLooseSimulation.simulate");
      }
    });
  });

  test("a simulated part begins as its rig lays it, and comes to rest first only where its body asks", (): void => {
    const level: IAutoMovieRig = { ...HANGER, loose: HANGER.loose!.map((part) => (part.type === "joints" ? part : { ...part, rest: Float64Array.of(0, -0.1, 0, 0.5, -0.1, 0, 1, -0.1, 0) })) };
    for (const [settles, wanted] of [[undefined, [1, -0.1, 0]], [true, [0, -1.1, 0]]] as const) {
      const cord = run({ ...placeBody("post", level, {}, true), simulates: ["line"], ...(settles === undefined ? {} : { settles }) }, (timed, pieces, request) => simulateLoose(timed, { pieces }, request, 1, null).value);
      wanted.forEach((expected, axis) => near(cord.loose[0]!.parts[0]!.places[6 + axis]!, expected, 0.01, `axis ${axis} of the tip`));
    }
  });

  test("a body that is let go falls, and a run in two parts gives what one gives", (): void => {
    const body = placeBody("stone", BLOCK, { place: { position: { x: 0, y: 5, z: 0 }, rotation: TRIAL_ORIGIN.rotation } });
    run(body, (timed, pieces, request) => {
      const whole = valueOf(simulateLoose(timed, { pieces }, request, 1, null));
      const first = valueOf(simulateLoose(timed, { pieces }, request, 0.5, null));
      const second = valueOf(simulateLoose(timed, { pieces }, request, 1, first));
      assert.equal(whole.simulated, undefined);
      assert.deepEqual([first.interval, second.interval], [{ start: 0, end: 0.5 }, { start: 0.5, end: 1 }]);
      for (const [one, seconds] of [[whole, 0.5], [first, 0.5], [whole, 1], [second, 1]] as const)
        near(heightAt(one, seconds), 5 - (G * seconds * seconds) / 2, distance, `the height at ${seconds} s`);
    });
  });

  test("a fresh simulation after cancellation starts at the cut and a prior run continues there", (): void => {
    const body = placeBody("stone", BLOCK, { place: { position: { x: 0, y: 5, z: 0 }, rotation: TRIAL_ORIGIN.rotation } });
    run(body, (timed, pieces, request) => {
      const begin: number = timed.schedule.seconds.indexOf(0.5);
      assert.ok(begin > 0);
      const resumed: ITimed = { ...timed, begin };
      const held: IAutoMovieResolvedPieces = {
        body: 0, interval: LIFE, holder: -1, place: standCurve("place", [0, 3, 0], LIFE),
        attitude: standCurve("attitude", [0, 0, 0, 1], LIFE), coordinates: [], still: new Float64Array(0),
      };
      const fresh = valueOf(simulateLoose(resumed, { pieces: [held] }, request, 1, null));
      assert.deepEqual(fresh.interval, { start: 0.5, end: 1 });
      near(heightAt(fresh, 0.5), 3, distance, "position at cancellation");
      near(heightAt(fresh, 1), 3 - G / 8, distance, "fall after cancellation");
      const prior = valueOf(simulateLoose(timed, { pieces }, request, 0.5, null));
      const continued = valueOf(simulateLoose(resumed, { pieces }, request, 1, prior));
      assert.deepEqual(continued.interval, fresh.interval);
      near(heightAt(continued, 0.5), heightAt(prior, 0.5), distance, "handoff from the previous run");
      near(heightAt(continued, 1), 5 - G / 2, distance, "uninterrupted fall");

      // An unrelated decision at 0.5 s leaves the original course intact.
      // Cutting that course later still needs all its motion from 0 s.
      const whole = valueOf(simulateLoose(timed, { pieces }, request, 1, null));
      const course = { before: null, members: looseKey(timed.staging, request), bodies: Int32Array.of(0), leaders: request.leaders, runs: [whole], stopped: [] };
      const later = AutoMovieKinematicsLooseStopping.stop(resumed, { pieces }, [course], [request], 0.75, null);
      const kept = later[0]!.stopped[0]!;
      assert.deepEqual(kept.interval, { start: 0, end: 0.75 });
      near(heightAt(kept, 0.75), heightAt(whole, 0.75), distance, "fall across the unrelated decision");
    });
  });

  test("a cut in the second release uses its own request in either order", () => {
    run(placeBody("post", HANGER, {}, true), (timed, pieces, request) => {
      const middle = timed.schedule.seconds.indexOf(0.5);
      assert.ok(middle >= 0);
      const part = request.members[0]!.part;
      const span = (from: number, to: number): ILooseRequest =>
        ({ ...request, from, to, members: [{ part, from, to }] });
      const first = span(request.from, middle);
      const last = span(middle, request.to);
      const whole = valueOf(simulateLoose(timed, { pieces }, last, 1, null));
      const direct = valueOf(simulateLoose(timed, { pieces }, last, 0.75, null));
      assert.deepEqual(direct.interval, { start: 0.5, end: 0.75 });
      const course = {
        before: null, members: looseKey(timed.staging, last), bodies: Int32Array.of(0),
        leaders: last.leaders, runs: [whole], stopped: [],
      };
      for (const requests of [[first, last], [last, first]]) {
        const [cut] = AutoMovieKinematicsLooseStopping.stop(timed, { pieces }, [course], requests, 0.75, null);
        assert.deepEqual(cut!.stopped, [direct]);
      }
    });
  });

  test("a cut keeps the direct simulation's distinct errors, warning and fallback motion", (): void => {
    run(placeBody("stone", BLOCK), (timed, pieces, request) => {
      const whole = valueOf(simulateLoose(timed, { pieces }, request, 1, null));
      const course = { before: null, members: looseKey(timed.staging, request), bodies: Int32Array.of(0), leaders: request.leaders, runs: [whole], stopped: [] };
      const calls: IAutoMovieMotionInterval[] = [];
      const counted: ITimed = { ...timed, passes: {
        ...timed.passes,
        simulateLoose: (unit, props) => {
          calls.push(props.interval);
          const result = timed.passes.simulateLoose(unit, props);
          assert.ok(result.success);
          const error = stagingFinding({
            kind: "undecided", segments: [], value: 1, expected: "A decision", reason: "No decision", fix: "Resolve it.",
          });
          // The same body and reason can have two measured values. Only the copy repeats.
          return {
            success: false, value: result.value, errors: [error, { ...error, value: 2 }, { ...error }],
            warnings: [{ ...error, severity: "warning", kind: "missing" }],
          };
        },
      } };
      const direct = simulateLoose(counted, { pieces }, request, 0.5, null);
      assert.equal(direct.success, false);
      const found = findingsOf(direct);
      assert.deepEqual(found.map(({ kind, severity, segments, value }) => [kind, severity, segments, value]), [
        ["undecided", "error", ["bodies", 0], 1],
        ["undecided", "error", ["bodies", 0], 2],
        ["missing", "warning", ["bodies", 0], 1],
      ]);
      const [cut] = AutoMovieKinematicsLooseStopping.stop(counted, { pieces }, [course], [request], 0.5, null);
      assert.deepEqual(calls, [{ start: 0, end: 0.5 }, { start: 0, end: 0.5 }]);
      assert.deepEqual(cut!.stopped, [{ ...direct.value, findings: found }]);
      assert.equal(cut!.runs[0], whole);
    });
  });

  test("a cut isolates a missing carrier and runs only the crossing requests", (): void => {
    for (const scale of [0.5, 2]) {
      const rig = createBlockRig({
        id: `falling-${scale}`, half: { x: scale, y: scale / 2, z: scale / 3 }, mass: 2, sites: [],
      });
      const staging = {
        ...TRIAL_SETTING, id: "independent", end: atMoment("end"),
        bodies: [
          { ...placeBody("post", HANGER, {}, true), simulates: ["line"] },
          placeBody("free", rig, { place: {
            position: { x: 5, y: 5 * scale, z: 0 },
            rotation: scale < 1 ? TRIAL_ORIGIN.rotation : { x: 0, y: 0, z: 0.6, w: 0.8 },
          } }),
        ],
        statements: [momentAt("begin", 0), momentAt("end", 1)],
      };
      withTimed(staging, (timed) => {
        const pieces: readonly IAutoMovieResolvedPieces[] = [{
          body: 0, interval: LIFE, holder: -1, place: standCurve("place", [0, 0, 0], LIFE),
          attitude: standCurve("attitude", [0, 0, 0, 1], LIFE), coordinates: [], still: new Float64Array(0),
        }];
        const requests: readonly ILooseRequest[] = timed.staging.bodies.map(({ from, to }, body) => ({
          from, to, readers: new Int32Array(0), leaders: body === 0 ? Int32Array.of(0) : new Int32Array(0),
          members: [{ from, to, part: { body, link: null, loose: body === 0 ? 0 : null } }],
        }));
        const courses = requests.map((request, body) => ({
          members: looseKey(timed.staging, request), bodies: Int32Array.of(body), leaders: request.leaders, before: null, stopped: [],
          runs: [valueOf(simulateLoose(timed, { pieces }, request, 1, null))],
        }));
        const stiff = AutoMovieKinematicsLooseStopping.stiffen(timed.staging, timed.schedule);
        const line = HANGER.loose![0]!;
        assert.ok(line.type === "cord");
        assert.deepEqual(stiff.map(({ body }) => body), [0]);
        assert.deepEqual(stiff[0]!.parts[0]!.places, Float32Array.from(line.rest));
        assert.deepEqual(stiff[0]!.parts[0]!.speeds, new Float32Array(line.rest.length));
        for (const request of requests)
          assert.equal(AutoMovieKinematicsLooseStopping.moverOf(timed, request.members[0]!.part), "simulation");
        const calls: IAutoMovieMotionInterval[] = [];
        const counted: ITimed = { ...timed, passes: {
          ...timed.passes,
          simulateLoose: (unit, props) => {
            calls.push(props.interval);
            return timed.passes.simulateLoose(unit, props);
          },
        } };
        const stop = (second: number, asked: readonly ILooseRequest[], carrier: readonly IAutoMovieResolvedPieces[]) =>
          AutoMovieKinematicsLooseStopping.stop(counted, { pieces: carrier }, courses, asked, second, null);
        assert.deepEqual(stop(0, requests, pieces).map((one) => one.stopped), [[], []]);
        assert.deepEqual(stop(1, requests, pieces).map((one) => one.stopped), courses.map((one) => one.runs));
        assert.deepEqual(stop(0.5, [], pieces).map((one) => one.stopped), [[], []]);
        assert.deepEqual(calls, []);

        const partial = stop(0.5, [...requests].reverse(), []);
        const missing = partial[0]!.stopped[0]!;
        assert.deepEqual(missing.interval, { start: 0, end: 0.5 });
        assert.deepEqual(missing.loose, []);
        assert.deepEqual(missing.findings?.map(({ segments, severity }) => [segments, severity]), [[["bodies", 0], "error"]]);
        assert.deepEqual(calls, [{ start: 0, end: 0.5 }]);
        const valid = partial[1]!.stopped[0]!;
        near(heightAt(valid, 0.5), 5 * scale - G / 8, distance, "the independent fall");
        assert.equal(valid.findings, undefined);

        const complete = stop(0.5, requests, pieces);
        assert.deepEqual(complete[1]!.stopped[0], valid);
        assert.equal(complete[0]!.stopped[0]!.findings, undefined);
        assert.equal(complete[0]!.stopped[0]!.loose[0]!.parts[0]!.points, line.rest.length / 3);
        assert.deepEqual(calls, Array.from({ length: 3 }, () => ({ start: 0, end: 0.5 })));
      });
    }
  });

  test("a tie that cannot be stretched is slack until its length and then holds", (): void => {
    const length: number = 0.2;
    const staging = {
      ...TRIAL_SETTING, id: "tied", end: atMoment("end"), bodies: [placeBody("stone", BLOCK)],
      statements: [
        momentAt("begin", 0), momentAt("end", 1),
        {
          type: "influence", id: "ties", when: spanOf(atMoment("begin"), atMoment("end")),
          law: { type: "tie", a: TRIAL_WORLD, b: onBody("stone"), length, stretch: null },
        } as const,
      ],
    };
    withTimed(staging, (timed) => {
      const { from, to } = timed.staging.bodies[0]!;
      const request: ILooseRequest = { members: [{ part: { body: 0, link: null, loose: null }, from, to }], leaders: new Int32Array(0), readers: new Int32Array(0), from, to };
      const answer: ILooseRun = valueOf(simulateLoose(timed, { pieces: [] }, request, 1, null));
      // It falls this far in a tenth of a second, and its whole length in two.
      near(heightAt(answer, 0.1), -(G * 0.1 * 0.1) / 2, distance, "the height while it is slack");
      // A step that ends with the way too long gives back what the way is pulled apart by.
      near(heightAt(answer, 1), -length, 2 * distance, "the height while it is taut");
    });
  });

  test("two bodies that hold a third one between them bear it by their weights", (): void => {
    const [left, right]: readonly [number, number] = [1, 3];
    const places = [[-1, 0, 0], [1, 0, 0], [(right - left) / (left + right), 0, 0]] as const;
    const bodies = ["left", "right", "stone"].map((id, index) => {
      const [x, y, z] = places[index]!;
      return placeBody(id, BLOCK, { place: { position: { x, y, z }, rotation: TRIAL_ORIGIN.rotation } }, index < 2);
    });
    const staging = {
      ...TRIAL_SETTING, id: "borne", end: atMoment("end"), bodies,
      statements: [
        momentAt("begin", 0), momentAt("end", 1),
        {
          type: "relation", id: "holds", during: spanOf(atMoment("begin"), atMoment("end")), meet: "frames",
          a: { type: "between", members: [{ frame: onBody("left"), weight: left }, { frame: onBody("right"), weight: right }] }, b: onBody("stone"),
        } as const,
      ],
    };
    withTimed(staging, (timed) => {
      const { from, to } = timed.staging.bodies[2]!;
      const pieces: readonly IAutoMovieResolvedPieces[] = [0, 1].map((body) => ({
        body, interval: LIFE, holder: -1, place: standCurve("place", places[body]!, LIFE), attitude: standCurve("attitude", [0, 0, 0, 1], LIFE), coordinates: [], still: new Float64Array(0),
      }));
      const { loads } = valueOf(simulateLoose(timed, { pieces }, {
        members: [{ part: { body: 2, link: null, loose: null }, from, to }], leaders: Int32Array.of(0, 1), readers: new Int32Array(0), from, to,
      }, 1, null));
      for (const [body, share] of [[0, left / (left + right)], [1, right / (left + right)]] as const) {
        const pull: Float64Array = new Float64Array(3);
        for (const load of loads.filter((one) => one.body === body)) {
          const own: Float64Array = new Float64Array(3);
          AutoMovieGeometryCubicPieceOperations.readStagedCurve(load.force, 0.5, "left", own);
          own.forEach((value, axis) => (pull[axis] = pull[axis]! + value));
        }
        // What a step may leave open lets a push be known to a 300th of the weight.
        near(pull[1]!, -2 * G * share, (2 * G) / 300, `the pull on body ${body}`);
      }
    });
  });

  test("a cord that an earlier motion leaves aside goes on from there, and one that stood nowhere is laid by its rig", (): void => {
    run({ ...placeBody("post", HANGER, {}, true), simulates: ["line"] }, (timed, pieces, request) => {
      const continued = (loose: Float32Array, speeds: Float32Array): ITimed => ({
        ...timed,
        staging: {
          ...timed.staging,
          bodies: timed.staging.bodies.map((body) => ({ ...body, start: { ...body.start!, loose: { loose: [loose], looseSpeeds: [speeds], cells: [null] } } })),
        },
      });
      // The rest shape is swung about the point that holds it, so nothing is stretched.
      const [across, down]: readonly [number, number] = [0.6, 0.8];
      const aside: Float32Array = Float32Array.of(0, -0.1, 0, 0.5 * across, -0.1 - 0.5 * down, 0, across, -0.1 - down, 0);
      const speeds: Float32Array = Float32Array.of(0, 0, 0, 0, 0, 0.25, 0, 0, 0.5);
      const { loose } = valueOf(simulateLoose(continued(aside, speeds), { pieces }, request, 1, null));
      const [{ places, speeds: first, points }] = loose[0]!.parts as readonly [IAutoMovieStagedLoose];
      assert.equal(points, 3);
      aside.forEach((expected, number) => near(places[number]!, expected, distance, `place ${number}`));
      speeds.forEach((expected, number) => near(first[number]!, expected, distance, `speed ${number}`));

      const props = { pieces, members: request.members, known: [], tell: () => undefined };
      // The state belongs to the begin of the body alone.
      for (const [own, second, tip] of [[continued(aside, speeds), 0, across], [continued(aside, speeds), 0.5, 0], [continued(new Float32Array(0), new Float32Array(0)), 0, 0]] as const)
        near(beginStates({ ...props, timed: own, second })[0]!.places[6]!, tip, distance, `the tip at ${second} s`);
    });
  });

  test("in a staging that asks for no time beyond its begin nothing is run on", (): void => {
    run(placeBody("post", HANGER, {}, true), (timed, pieces, request) => {
      const none = valueOf(simulateLoose(timed, { pieces }, request, 0, null));
      assert.deepEqual([none.interval, none.loose, none.pieces], [{ start: 0, end: 0 }, [], []]);
    });
  });

  test("a body leaves with its place and its speeds, and without a place it has no state", (): void => {
    const velocity = { linear: { x: 3, y: 0, z: 0 }, angular: { x: 0, y: 90, z: 0 } };
    run(placeBody("stone", BLOCK, { velocity }), (timed, pieces, { members }) => {
      const props = { pieces, members, second: 0, known: [], tell: () => undefined };
      const { places, speeds } = beginStates({ ...props, timed })[0]!;
      assert.deepEqual([Array.from(places), Array.from(speeds)], [[0, 0, 0, 0, 0, 0, 1], [3, 0, 0, 0, 90, 0]]);
      const lost: ITimed = { ...timed, staging: { ...timed.staging, bodies: timed.staging.bodies.map((one) => ({ ...one, start: null })) } };
      assert.deepEqual(beginStates({ ...props, timed: lost }), []);
    });
  });

  test("two free bodies parting by relation.end.speed share momentum at the start of their loose run", (): void => {
    const gunRig: IAutoMovieRig = createBlockRig({
      id: "gun",
      half: { x: 0.1, y: 0.1, z: 0.1 },
      mass: 2,
      sites: [{ id: "top", frame: { position: { x: 0, y: 0.1, z: 0 }, rotation: TRIAL_ORIGIN.rotation } }],
    });
    const boltRig: IAutoMovieRig = createBlockRig({
      id: "bolt",
      half: { x: 0.01, y: 0.01, z: 0.01 },
      mass: 0.05,
      sites: [{ id: "bottom", frame: { position: { x: 0, y: -0.01, z: 0 }, rotation: TRIAL_ORIGIN.rotation } }],
    });
    const staging = {
      ...TRIAL_SETTING,
      id: "charge",
      gravity: { x: 0, y: 0, z: 0 },
      end: atMoment("end"),
      bodies: [
        placeBody("gun", gunRig, { place: { position: { x: 0, y: 1, z: 0 }, rotation: TRIAL_ORIGIN.rotation } }),
        placeBody("bolt", boltRig, { place: { position: { x: 0, y: 1.11, z: 0 }, rotation: TRIAL_ORIGIN.rotation } }),
      ],
      statements: [
        momentAt("begin", 0),
        momentAt("launch", 0.5),
        momentAt("end", 1.5),
        {
          type: "relation" as const,
          id: "grips",
          during: spanOf(atMoment("begin"), atMoment("launch")),
          meet: "frames" as const,
          a: onBody("gun", "top"),
          b: onBody("bolt", "bottom"),
          end: { over: 0, speed: 20.5, speedTolerance: 0.05 },
        },
      ],
    };
    withTimed(staging, (timed) => {
      const before = { start: 0, end: 0.5 };
      const pieces: readonly IAutoMovieResolvedPieces[] = [
        { body: 0, interval: before, holder: -1, place: standCurve("place", [0, 1, 0], before), attitude: standCurve("attitude", [0, 0, 0, 1], before), coordinates: [], still: new Float64Array(0) },
        { body: 1, interval: before, holder: -1, place: standCurve("place", [0, 1.11, 0], before), attitude: standCurve("attitude", [0, 0, 0, 1], before), coordinates: [], still: new Float64Array(0) },
      ];
      const launch: number = timed.staging.moments.findIndex((one) => one.statement?.path.at(-1) === "launch");
      const end: number = timed.staging.moments.findIndex((one) => one.statement?.path.at(-1) === "end");
      const members: ILooseRequest["members"] = [
        { part: { body: 0, link: null, loose: null }, from: launch, to: end },
        { part: { body: 1, link: null, loose: null }, from: launch, to: end },
      ];
      const states = beginStates({ timed, pieces, members, second: 0.5, known: [], tell: () => undefined });
      // 2 kg gun vs 0.05 kg bolt parting along +Y at 20.5 m/s: bolt gets +20 m/s, gun gets -0.5 m/s.
      near(states[0]!.speeds[1]!, -0.5, 1e-4, "gun recoil speed");
      near(states[1]!.speeds[1]!, 20, 1e-4, "bolt launch speed");
    });
  });
});

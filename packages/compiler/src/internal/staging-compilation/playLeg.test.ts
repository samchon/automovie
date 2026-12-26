import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRigidTransform,
  AutoMovieGeometryVector3 as Vector,
} from "@automovie/geometry";
import type {
  IAutoMovieResolvedFrameFixed,
  IAutoMovieResolvedPieces,
  IAutoMovieRigidTransform,
  IAutoMovieRig,
  IAutoMovieStagedCurve,
  IAutoMovieStaging,
  IAutoMovieStagingStatement,
} from "@automovie/interface";
import {
  type AutoMovieKinematicsBaseChecking,
  AutoMovieKinematicsMotionPlaying,
  AutoMovieKinematicsMovementWriting,
  AutoMovieKinematicsStagingOpening,
  AutoMovieKinematicsStepPlaying,
  type AutoMovieKinematicsTouchFinding,
} from "@automovie/kinematics";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieCompilerRecording } from "../../services/AutoMovieCompilerRecording";
import { createDatabase } from "../records/createDatabase";
import { read } from "../test/read";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { createExcavatorPipe } from "../test/trial/createExcavatorPipe";
import { createPersonGlass } from "../test/trial/createPersonGlass";
import { distance } from "../test/trial/distance";
import { goalOnValue } from "../test/trial/goalOnValue";
import { momentAt } from "../test/trial/momentAt";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { within } from "../test/trial/within";
import type { ILegPlayed } from "./ILegPlayed";
import { openLeg } from "./openLeg";
import { playLeg } from "./playLeg";
import { registerPasses } from "./registerPasses";

const slowArmRig = (): IAutoMovieRig => ({
  type: "rig",
  id: "slow-arm",
  materials: [{ id: "steel", friction: 0.5, restitution: 0, compliance: 0, damping: 0 }],
  links: [
    { id: "base", mass: null, solids: [] },
    {
      id: "limb",
      mass: { mass: 1, centre: { x: 0.25, y: 0, z: 0 }, moments: { x: 0.01, y: 0.02, z: 0.02 }, products: { x: 0, y: 0, z: 0 } },
      solids: [{
        kind: "box",
        id: "bar",
        material: "steel",
        halfExtents: { x: 0.25, y: 0.03, z: 0.03 },
        transform: { position: { x: 0.25, y: 0, z: 0 }, rotation: TRIAL_ORIGIN.rotation },
      }],
    },
  ],
  joints: [{
    id: "hinge",
    parent: "base",
    child: "limb",
    frame: TRIAL_ORIGIN,
    motion: {
      type: "axes",
      axes: [{
        id: "turn",
        motion: "turn",
        direction: { x: 0, y: 0, z: 1 },
        range: { least: -90, most: 90 },
        rest: 0,
        // 30 deg/s forces a retime when turning 60 deg from `begin` (0 s) to `reached` (initial least 0.5 s).
        speed: 30,
      }],
    },
  }],
});

const retimeStaging = (): IAutoMovieStaging => ({
  ...TRIAL_SETTING,
  id: "retime-touch-guard",
  end: atMoment("end"),
  bodies: [
    placeBody("arm", slowArmRig(), { place: TRIAL_ORIGIN }, true),
    placeBody(
      "aside",
      createBlockRig({ id: "aside", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, sites: [] }),
      { place: { position: { x: 5, y: 0, z: 0 }, rotation: TRIAL_ORIGIN.rotation } },
      true,
    ),
  ],
  statements: [
    momentAt("begin", 0),
    {
      type: "instant",
      id: "reached",
      bounds: [{ after: atMoment("begin"), least: 0.5, most: 5 }],
    },
    momentAt("end", 5),
    goalOnValue({
      id: "lift",
      at: atMoment("reached"),
      body: "arm",
      of: "hinge",
      axis: "turn",
      value: 60,
      spread: 0,
    }),
  ],
});

const frameOn = (body: number): IAutoMovieResolvedFrameFixed => ({
  type: "fixed",
  body,
  link: 0,
  site: -1,
  transform: TRIAL_ORIGIN,
});

const touchAt = (second: number): AutoMovieKinematicsTouchFinding.IFoundTouch => ({
  meeting: "meets",
  moment: null,
  second,
  until: null,
  a: frameOn(0),
  b: frameOn(1),
});

describe("playLeg retiming reuse guard (Rank #3)", (): void => {
  const runWithTouch = (touchSecond: number): {
    readonly solveCalls: number;
    readonly playCalls: number;
    readonly finalTouches: readonly AutoMovieKinematicsTouchFinding.IFoundTouch[];
    readonly reachedSecond: number;
  } => {
    const db = createDatabase();
    try {
      const register = registerPasses(AutoMovieCompilerRecording.create({ registry: db }));
      let solveCalls: number = 0;
      let playCalls: number = 0;
      const result = read(db, (context) => {
        const base = register(context);
        const passes: AutoMovieKinematicsStepPlaying.IPasses = {
          ...base,
          solveTimes: (unit, props) => {
            ++solveCalls;
            return base.solveTimes(unit, props);
          },
        };
        const declared = AutoMovieKinematicsStagingOpening.read({
          passes,
          staging: retimeStaging(),
          rig: () => { throw new Error("inline rigs only"); },
        });
        assert.ok(declared.success);
        const leg: AutoMovieKinematicsStepPlaying.ILeg = {
          second: -Infinity,
          by: null,
          decided: [],
          passed: new Map(),
          curved: new Map(),
          locks: [],
        };
        const played = playLeg({
          passes,
          staging: declared.value.staging,
          reads: declared.value.reads,
          leg,
          state: {
            durations: [],
            limits: new Map(),
            wanted: [],
            touches: [touchAt(touchSecond)],
            counts: new Map([["touches", 1]]),
          },
          open: (times) => {
            ++playCalls;
            return openLeg({ before: null, timed: times, requests: times.requests, leg }).opened;
          },
          ends: () => Infinity,
        });
        assert.ok(played.success);
        const reachedIndex: number = declared.value.staging.statements.find(
          ({ statement }) => statement.type === "instant" && statement.id === "reached",
        )!.from;
        return {
          finalTouches: played.value.state.touches ?? [],
          reachedSecond: played.value.timed.schedule.seconds[reachedIndex]!,
        };
      });
      return { solveCalls, playCalls, ...result };
    } finally {
      db.close();
    }
  };

  test("preserves an early touch across a retime with 2 time settings total (0 extra renew solves), while a dropped touch behind the moved moment adds 1 setting", (): void => {
    // Early touch (0.2 s < initial `reached` 0.5 s) stays valid when `reached` moves later:
    // initial solve (1) + requested retime solve inside playSteps (1) = 2 settings, 2 play calls, 0 extra renew solves!
    const preserved = runWithTouch(0.2);
    assert.ok(preserved.reachedSecond > 0.6, `expected reached to move past 0.5 s, got ${preserved.reachedSecond}`);
    assert.equal(preserved.playCalls, 2);
    assert.equal(preserved.solveCalls, 2);
    assert.equal(preserved.finalTouches.length, 1);
    assert.equal(preserved.finalTouches[0]!.second, 0.2);

    // Late touch (1.5 s > initial `reached` 0.5 s) is dropped when `reached` moves later:
    // adds exactly +1 time setting for the dropped touch (`solveCalls === 3`), still 2 play calls!
    const dropped = runWithTouch(1.5);
    assert.equal(dropped.reachedSecond, preserved.reachedSecond);
    assert.equal(dropped.playCalls, 2);
    assert.equal(dropped.solveCalls, 3);
    assert.deepEqual(dropped.finalTouches, []);
  });
});

/** Record what each round asked for without taking over any of the passes. */
function observeLeg(staging: IAutoMovieStaging, inspect: (
  played: ILegPlayed,
  stages: ReadonlyMap<string, readonly IAutoMovieResolvedPieces[]>,
  calls: object,
) => void, observe?: {
  readonly onJoin: (props: Parameters<AutoMovieKinematicsStepPlaying.IPasses["joinPoses"]>[0]) => void;
  readonly onCheck: (props: AutoMovieKinematicsBaseChecking.IProps, result: AutoMovieKinematicsBaseChecking.IChecked) => void;
}): void {
  const db = createDatabase();
  try {
    const register = registerPasses(AutoMovieCompilerRecording.create({ registry: db }));
    read(db, (context) => {
      const base = register(context);
      const clocks: object[] = [];
      const times: object[] = [];
      const stages = new Map<string, readonly IAutoMovieResolvedPieces[]>();
      const calls = { solved: 0, joined: 0, checked: 0, clocks, times };
      const passes: AutoMovieKinematicsStepPlaying.IPasses = {
        ...base,
        solvePose: (unit, props) => {
          ++calls.solved;
          return base.solvePose(unit, props);
        },
        timeWay: (unit, props) => {
          const result = base.timeWay(unit, props);
          const clock = result.value;
          const track = clock?.tight == null ? undefined : props.along[clock.tight.track];
          clocks.push({
            unit, ask: props.duration, least: clock?.least, duration: clock?.duration, tight: clock?.tight,
            axes: props.along.map(({ curve }) => curve.times.length),
            limit: track?.limit, rests: props.rests.length, scalar: clock?.scalar?.track,
          });
          return result;
        },
        solveTimes: (unit, props) => {
          const result = base.solveTimes(unit, props);
          times.push({
            seconds: Array.from(result.value.seconds),
            bounds: props.durations.slice(props.declared).filter((bound) => bound.least > 0)
              .map(({ from, to, least, limit }) => [from, to, least, limit]),
          });
          return result;
        },
        joinPoses: (props) => {
          ++calls.joined;
          observe?.onJoin(props);
          if (props.base !== null && props.knots.some(({ second }) => second === VIA) &&
            props.unknowns.some(({ root }) => !root) && !stages.has("beforeVia"))
            stages.set("beforeVia", props.base);
          return base.joinPoses(props);
        },
        checkBase: (unit, props) => {
          ++calls.checked;
          if (!stages.has("firstCheck")) stages.set("firstCheck", props.pieces);
          stages.set("lastCheck", props.pieces);
          const result = base.checkBase(unit, props);
          if (result.success) observe?.onCheck(props, result.value);
          return result;
        },
      };
      const declared = AutoMovieKinematicsStagingOpening.read({
        passes, staging,
        rig: () => { throw new Error("inline rigs only"); },
      });
      assert.ok(declared.success);
      const leg: AutoMovieKinematicsStepPlaying.ILeg = {
        second: -Infinity, by: null, decided: [], passed: new Map(), curved: new Map(), locks: [],
      };
      const result = playLeg({
        passes, staging: declared.value.staging, reads: declared.value.reads, leg,
        state: { durations: [], limits: new Map(), wanted: [], counts: new Map() },
        open: (timed) => openLeg({ before: null, timed, requests: timed.requests, leg }).opened,
        ends: () => Infinity,
      });
      assert.ok(result.success);
      inspect(result.value, stages, calls);
    });
  } finally {
    db.close();
  }
}

for (const variant of ["base", "bare"] as const)
  for (const scale of [1, 0.5])
    test(`playLeg swing clock ${variant} scale ${scale}`, (): void => {
      observeLeg(createExcavatorPipe(scale, variant), ({ timed, played, state }, _stages, calls) => {
        const moment = (id: string): number => timed.staging.statements.find(
          ({ statement }) => statement.type === "instant" && statement.id === id,
        )!.from;
        const from: number = moment("up");
        const to: number = moment("over");
        const { seconds } = timed.schedule;
        const elapsed: number = seconds[to]! - seconds[from]!;
        // 90 degrees from rest back to rest. The speed at the halfway point is below 59.4 deg/s.
        const least: number = 2 * Math.sqrt(90 / 29.7);
        const ways = timed.ways.map(({ way, interval, joints }) => ({
          id: timed.staging.statements[way.statement]?.statement.id, interval,
          axes: joints?.map(({ coordinate, speed, acceleration }) => [coordinate, speed, acceleration]),
        }));
        const details = JSON.stringify({
          scale, variant, from, to, elapsed, least,
          rounds: played.rounds, counts: Array.from(state.counts), ways, calls,
        });
        assert.ok(elapsed >= least - 0.001 && elapsed <= least * 1.05, details);
      });
    });

/** Quarter of the declared free interval before the grasp is the approach checkpoint. */
const VIA: number = 1.21 - (1.21 - 0.02) / 4;

/** Replay the same lift with a continuous second derivative at its interior sample. */
function curvedLift(curve: IAutoMovieStagedCurve | null): IAutoMovieStagedCurve | null {
  if (curve === null) return null;
  const knot = curve.times.indexOf(VIA);
  if (knot < 1 || knot + 1 >= curve.times.length) return curve;
  const { cubicRate, cubicValue, writeCubicPiece } = AutoMovieGeometryCubicPieceOperations;
  const coefficients = curve.coefficients.slice();
  const a = 4 * (knot - 1);
  const b = 4 * knot;
  const h = VIA - curve.times[knot - 1]!;
  const k = curve.times[knot + 1]! - VIA;
  const first = coefficients[a]!;
  const before = coefficients[a + 1]!;
  const at = coefficients[b]!;
  const last = cubicValue(coefficients, b, k);
  const after = cubicRate(coefficients, b, k);
  const rate = (k * (3 * (at - first) / h - before) + h * (3 * (last - at) / k - after)) / (2 * (h + k));
  writeCubicPiece(coefficients, a, h, first, before, at, rate);
  writeCubicPiece(coefficients, b, k, at, rate, last, after);
  return { ...curve, coefficients };
}

function openReach(timed: AutoMovieKinematicsStepPlaying.ITimed, pieces: readonly IAutoMovieResolvedPieces[]) {
  const motion = AutoMovieKinematicsMovementWriting.write(timed, { pieces }, { name: null, loose: [] }).value;
  assert.ok(motion !== null);
  const opened = AutoMovieKinematicsMotionPlaying.prepare({ motion });
  assert.ok(opened.success);
  const person = motion.bodies.findIndex(({ id }) => id === "person");
  const glass = motion.bodies.findIndex(({ id }) => id === "glass");
  const rig = motion.bodies[person]!.rig;
  const site = rig.rig.sites?.find(({ id }) => id === "rightPalm")?.on;
  assert.ok(site?.type === "link");
  const hand = rig.links.findIndex(({ id }) => id === site.id);
  const shoulder = rig.links.findIndex(({ id }) => id === "rightUpperArm");
  const arm = rig.coordinates.findIndex(({ of, axis }) => of === "rightShoulder" && axis === "x");
  const elbow = rig.coordinates.findIndex(({ of, axis }) => of === "rightElbow" && axis === "bend");
  assert.ok([person, glass, hand, shoulder, arm, elbow].every((index) => index >= 0));
  const bodyAt = (body: number, second: number) => {
    const sample = opened.value.read({ second, side: "right", rates: true }).bodies[body];
    assert.ok(sample?.type === "present");
    return sample;
  };
  const frame = (body: number, link: number, second: number): IAutoMovieRigidTransform => {
    const at = bodyAt(body, second).frames;
    const i: number = link * 7;
    return {
      position: { x: at[i]!, y: at[i + 1]!, z: at[i + 2]! },
      rotation: { x: at[i + 3]!, y: at[i + 4]!, z: at[i + 5]!, w: at[i + 6]! },
    };
  };
  const palm = (second: number) => AutoMovieGeometryRigidTransform.prepareCompose(frame(person, hand, second))(site.frame);
  const speed = (second: number): number => distance(palm(second + 0.001).position, palm(second - 0.001).position) / 0.002;
  const via = palm(VIA);
  const offset = AutoMovieGeometryQuaternion.rotateVector(via.rotation, { x: 0, y: 0.035, z: -0.02 });
  const gap = via.position.y + offset.y - frame(glass, 0, VIA).position.y;
  const contributions = (second: number) => {
    const values = bodyAt(person, second).velocities!;
    const point = palm(second).position;
    const speedAt = (link: number) => {
      const at = link * 6;
      const linear = { x: values[at]!, y: values[at + 1]!, z: values[at + 2]! };
      const angular = { x: values[at + 3]!, y: values[at + 4]!, z: values[at + 5]! };
      const radius = Vector.subtract(point, frame(person, link, second).position);
      return Vector.addScaled(linear, Vector.cross(angular, radius), AutoMovieGeometryMath.radians(1));
    };
    const velocity = speedAt(hand);
    const magnitude = Math.sqrt(Vector.dot(velocity, velocity));
    const by: Record<string, number> = {};
    for (let i = hand; ; i = rig.links[i]!.parent) {
      const local = i === 0 ? speedAt(i) : Vector.subtract(speedAt(i), speedAt(rig.links[i]!.parent));
      by[rig.links[i]!.id] = Vector.dot(local, velocity) / magnitude;
      if (i === 0) break;
    }
    return { second, magnitude, by };
  };
  return { motion, bodyAt, person, hand, glass, shoulder, arm, elbow, frame, palm, speed, via, gap, contributions };
}

function readReach(timed: AutoMovieKinematicsStepPlaying.ITimed, pieces: readonly IAutoMovieResolvedPieces[]) {
  const { motion, bodyAt, person, glass, shoulder, arm, elbow, frame, palm, speed, via, gap } = openReach(timed, pieces);
  const reach = within(0.03, 1.2, 300);
  const speeds = reach.map(speed);
  const greatest: number = Math.max(...speeds);
  const peaks = speeds.flatMap((value, index) =>
    index > 0 && value > speeds[index - 1]! && value >= (speeds[index + 1] ?? Infinity) && value > 0.1 * greatest
      ? [[reach[index], value]] : []);
  const shoulderAt = (second: number) => frame(person, shoulder, second).position;
  const start = shoulderAt(0);
  const excursion = Math.max(...within(0, motion.interval.end, 200).map((second) => distance(shoulderAt(second), start)));
  const tilt = Math.max(...within(1.21, 4.43, 100).map((second) => {
    const { x, y, z, w } = frame(glass, 0, second).rotation;
    return AutoMovieGeometryMath.degrees(2 * AutoMovieGeometryMath.atan2(Math.sqrt(x * x + z * z), Math.sqrt(y * y + w * w)));
  }));
  const grasp = bodyAt(person, 1.21).values;
  const pairs = reach.map((second) => {
    const { values } = bodyAt(person, second);
    return [values[arm]!, values[elbow]!] as const;
  });
  const centre = (index: 0 | 1): number => pairs.reduce((sum, pair) => sum + pair[index], 0) / pairs.length;
  const a: number = centre(0);
  const b: number = centre(1);
  let aa: number = 0;
  let ab: number = 0;
  let bb: number = 0;
  for (const [x, y] of pairs) {
    aa += (x - a) * (x - a);
    bb += (y - b) * (y - b);
    ab += (x - a) * (y - b);
  }
  return {
    peaks, greatest, share: reach[speeds.indexOf(greatest)]! / 1.21,
    viaSpeed: speed(VIA), minimumMean: distance(via.position, palm(1.21).position) / (1.21 - VIA),
    gap,
    tilt, excursion, arm: grasp[arm]!, elbow: grasp[elbow]!, correlation: ab / Math.sqrt(aa * bb),
  };
}

for (const variant of ["base", "bare"] as const)
  for (const [stature, mass] of [[1.75, 70], [1.55, 52]] as const)
    test(`playLeg reach speed ${variant} stature ${stature}`, (): void => {
      observeLeg(createPersonGlass(stature, mass, variant), ({ timed, played }, stages, calls) => {
        const { movement } = played;
        const body: number = timed.staging.bodies.findIndex(({ id }) => id === "person");
        // Replay a prefix of the actual corrections on the same stated movement.
        // The settled mass curves stay unchanged in this comparison.
        const layer = (count: number, smooth = false) => {
          const output = AutoMovieKinematicsStepPlaying.move(timed, {
            ...movement, corrections: movement.corrections.slice(0, count).map((part, i) =>
              smooth && i === via ? { ...part, coordinates: part.coordinates.map(curvedLift) } : part), raised: [],
          });
          assert.ok(output.value !== null);
          return output.value.pieces;
        };
        const via: number = movement.corrections.findIndex((part) =>
          part.body === body && part.coordinates.some((curve) => curve?.times.includes(VIA)));
        const stagesToRead = new Map(stages);
        stagesToRead.set("statedWithFinalMass", layer(0));
        if (via >= 0) stagesToRead.set("throughViaWithFinalMass", layer(via + 1));
        if (via >= 0) {
          stagesToRead.set("continuousVia", layer(via + 1, true));
          stagesToRead.set("continuousFinal", layer(movement.corrections.length, true));
        }
        const observed = Array.from(stagesToRead, ([name, pieces]) => {
          // A join may receive just the corrected body. Keep the others at their final placements.
          const bodies = new Set(pieces.map((part) => part.body));
          const complete = [...pieces, ...movement.pieces.filter((part) => !bodies.has(part.body))];
          return { name, ...readReach(timed, complete) };
        });
        const final = readReach(timed, movement.pieces);
        const prefixes = movement.corrections.flatMap((part, index) => {
          if (index < via || part.interval.start >= 1.21 || part.interval.end <= 0.02) return [];
          const { bodyAt, person, hand, arm, elbow, speed, gap } = openReach(timed, layer(index + 1));
          const checkpoints = [0.02, 0.26, 0.32, 0.4, 0.52, 0.77, VIA, 1.04, 1.21].map((second) => {
            const pose = bodyAt(person, second);
            return [second, speed(second), pose.rates![arm], pose.rates![elbow], pose.values[arm], pose.values[elbow],
              ...pose.velocities!.slice(6 * hand, 6 * hand + 3)];
          });
          const axes = part.coordinates.flatMap((curve, axis) => curve == null ? [] : [axis]);
          return [{ index, body: part.body, interval: part.interval, axes, gap, checkpoints }];
        });
        const { contributions } = openReach(timed, movement.pieces);
        const parts = [1.21 * final.share, 1.21 * 0.343, 0.52, VIA, 1.04].map(contributions);
        const detail = JSON.stringify({ variant, stature, via, observed, final, prefixes, calls, parts });
        assert.equal(final.peaks.length, 1, detail);
        assert.ok(Math.abs(final.share - 0.343) <= 0.057, detail);
        assert.ok(final.excursion <= 0.081 && final.tilt <= 1, detail);
        if (variant === "base") {
          assert.ok(Math.abs(final.greatest - 0.551) <= 0.078, detail);
          assert.ok(Math.abs(final.arm - 48.9) <= 6.1 && Math.abs(final.elbow - 42.5) <= 8.3, detail);
          assert.ok(final.correlation <= -0.95, detail);
        }
      });
    });

test("a fastest swing keeps its clock without a shared support interval and without a load", (): void => {
  const original = createExcavatorPipe(1, "base");
  const observe = (load: boolean) => {
    const staging: IAutoMovieStaging = {
      ...original,
      bodies: load ? original.bodies : original.bodies.filter(({ id }) => id !== "pipe"),
      statements: original.statements.flatMap((statement): readonly IAutoMovieStagingStatement[] => {
        if (statement.type !== "relation") return [statement];
        if (!load) return [];
        if (statement.id === "onA")
          return [{ ...statement, during: spanOf(atMoment("begin"), atMoment("grip")) }];
        if (statement.id === "onB")
          return [{ ...statement, during: spanOf(atMoment("lay")) }];
        return [statement];
      }),
    };
    const violations: object[] = [];
    const checks: object[] = [];
    const joined: number[][] = [];
    let elapsed: number = 0;
    let previous: number = 0;
    let solved: number = 0;
    observeLeg(staging, ({ timed }) => {
      const swing = timed.ways.find(({ way }) => timed.staging.statements[way.statement]?.statement.id === "to-over");
      assert.ok(swing !== undefined);
      elapsed = swing.interval.end - swing.interval.start;
    }, {
      onJoin: ({ knots, unknowns, staging: scene }) => {
        if (unknowns.some(({ body, coordinates }) =>
          scene.bodies[body]!.id === "machine" && coordinates.includes(0)))
          joined.push(knots.map(({ second }) => second));
      },
      onCheck: ({ pieces, staging: scene, schedule: { seconds } }, measured) => {
        const secondOf = (id: string): number => seconds[scene.statements.find(
          ({ statement }) => statement.type === "instant" && statement.id === id,
        )!.from]!;
        const up = secondOf("up");
        const over = secondOf("over");
        if (previous !== over) {
          checks.push({ at: solved, up, over, joins: joined.length });
          previous = over;
        }
        ++solved;
        const misses = measured.answers.requirements.flatMap(({ violations }) => violations)
          .filter(({ of, worst }) => of.type === "limit" && of.part === "swing" && of.field === "acceleration" &&
            worst >= up && worst <= over);
        const greatest = misses.sort((a, b) => (b.certain ?? 0) - (a.certain ?? 0))[0];
        if (greatest === undefined) return;
        const { reads, interval, worst, certain, remains } = greatest;
        const axis = reads[0]?.coordinates[0];
        const part = pieces.find((piece) => piece.body === reads[0]?.body &&
          piece.interval.start <= worst && piece.interval.end >= worst);
        const curve = part?.coordinates[axis ?? 0];
        if (curve == null) {
          violations.push({ solved, axis, interval, worst, certain, remains });
          return;
        }
        const read = (second: number, side: "left" | "right") => {
          const value = new Float64Array(1);
          const rate = new Float64Array(1);
          AutoMovieGeometryCubicPieceOperations.readStagedCurve(curve, second, side, value, rate);
          return [second, value[0], rate[0]];
        };
        const index = curve.times.findIndex((second) => second >= worst);
        violations.push({
          solved, count: misses.length, axis, interval, worst, certain, remains, knots: curve.times.length,
          slices: Array.from(curve.times.slice(Math.max(0, index - 2), index + 2), (second) =>
            [read(second, "left"), read(second, "right")]),
        });
      },
    });
    return { load, elapsed, violations, checks, joined };
  };
  const comparisons = [observe(true), observe(false)];
  const least = 2 * Math.sqrt(90 / 29.7);
  for (const { elapsed } of comparisons)
    assert.ok(elapsed >= least - 0.001 && elapsed <= 1.05 * least, JSON.stringify(comparisons));
});

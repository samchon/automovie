import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  IAutoMovieInstantReference,
  IAutoMovieResolvedDecision,
  IAutoMovieResolvedPieces,
  IAutoMovieStagedCurve,
  IAutoMovieStaging,
  IAutoMovieStagingPath,
  IAutoMovieStagingPredicate,
  IAutoMovieStagingResult,
  IAutoMovieStagingStatement,
} from "@automovie/interface";
import {
  AutoMovieKinematicsBaseChecking as Checking,
  AutoMovieKinematicsFindingPlacing,
  AutoMovieKinematicsMotionPlaying,
  AutoMovieKinematicsMovementJoining,
  AutoMovieKinematicsMovementWriting,
  AutoMovieKinematicsStagingOpening,
  type AutoMovieKinematicsStepPlaying,
} from "@automovie/kinematics";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieCompiler } from "../../AutoMovieCompiler";
import { AutoMovieCompilerRecording } from "../../services/AutoMovieCompilerRecording";
import { createDatabase } from "../records/createDatabase";
import { playInLegs } from "../test/playInLegs";
import { read } from "../test/read";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { createDrive } from "../test/trial/createDrive";
import { createRowRig } from "../test/trial/createRowRig";
import { goalOnPlace } from "../test/trial/goalOnPlace";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { stageLimbWalk } from "../test/trial/stageLimbWalk";
import { timeStaging } from "../test/trial/timeStaging";
import { watchStaging } from "../test/watchStaging";
import type { IEditionLeg } from "./IEditionLeg";
import { compileStagingMotion } from "./compileStagingMotion";
import { draftWindow } from "./draftWindow";
import { keepDraft } from "./keepDraft";
import { playLeg } from "./playLeg";
import { playLegs } from "./playLegs";
import { preparePlannedHorizon } from "./preparePlannedHorizon";
import { registerPasses } from "./registerPasses";
import { reportPlayed } from "./reportPlayed";

type Played = ReturnType<typeof playInLegs>;

function swing(displacement: number, eased: boolean): IAutoMovieStaging {
  const keys = ["start", "end"].map((at, i) => ({
    at: atMoment(at), values: [{ of: "bend", axis: "turn", value: i ? displacement : 0, rate: 0 }],
  }));
  // An eased wish prescribes the whole path. For a free interior, ask
  // for the same positions and rates separately over an editable base.
  const turns: IAutoMovieStagingStatement[] = eased
    ? [{ type: "keys", id: "turn", body: "arm", pace: { type: "eased" }, keys }]
    : [
        {
          type: "base", id: "turn", body: "arm", during: spanOf(atMoment("start"), atMoment("end")),
          pace: { type: "keyed" }, keys,
        },
        ...keys.map((key, i): IAutoMovieStagingStatement => ({
          type: "keys", id: "pin" + i, body: "arm", pace: { type: "keyed" }, keys: [key],
        })),
      ];
  return {
    ...TRIAL_SETTING, id: "swing", end: atMoment("end"),
    bodies: [placeBody("arm", createRowRig("arm", ["bend"], { acceleration: 32 }), {}, true)],
    statements: [momentAt("start", 0), momentAt("end", 1), ...turns],
  };
}

test("the public compiler retains the acceleration failure of a prescribed eased swing", () => {
  // A continuous acceleration starting and ending at zero cannot
  // attain 8 degrees in 1 second at the triangular profile's limit.
  const compiler = new AutoMovieCompiler();
  try {
    const staging = swing(8, true);
    assert.ok(compiler.replace([staging]).success);
    const result = compiler.staging.compile({ staging: staging.id });
    assert.ok(!result.success && result.value);
    const misses = result.value.report.limits.filter(({ limit, answer }) =>
      limit.field === "acceleration" && limit.limit.value === 32 && answer.outcome.type !== "met");
    assert.ok(misses.length > 0);
    assert.deepEqual(compiler.staging.compile({ staging: staging.id }), result);
  } finally {
    compiler.close();
  }
});

test("a compilation joins the failed endpoints once before the first split", () => {
  // A single rest-to-rest cubic reaches 48 deg/s². Two parabolas meet
  // the same keys at 32 deg/s², with speed 16 deg/s at their join.
  const open = () => {
    const joins: number[][] = [];
    const { compile, database } = watchStaging({
      watch: ({ joinPoses }) => ({
        joinPoses: (request) => {
          joins.push(request.knots.map(({ second }) => second));
          return joinPoses(request);
        },
      }),
    });
    return { joins, compile, database };
  };
  const live = open();
  const compile = (session: ReturnType<typeof open>, displacement: number) => {
    const staging = swing(displacement, false);
    const result = read(session.database, (context) => session.compile(context, { staging }));
    const calls = session.joins.splice(0);
    assert.ok(result.success && result.value, JSON.stringify({ calls, errors: result.success ? [] : result.errors }));
    const reader = AutoMovieKinematicsMotionPlaying.prepare({ motion: result.value.motion }).value;
    const sample = (second: number, side: "left" | "right") => {
      const body = reader.read({ second, side, rates: true }).bodies[0]!;
      assert.equal(body.type, "present");
      return [body.values[0], body.rates![0]];
    };
    assert.deepEqual(sample(0, "right"), [0, 0]);
    for (const side of ["left", "right"] as const)
      assert.deepEqual(sample(0.5, side), [displacement / 2, 2 * displacement]);
    assert.deepEqual(sample(1, "left"), [displacement, 0]);
    return { result, calls };
  };
  try {
    for (const [i, displacement] of [8, -8, 8].entries()) {
      const fresh = open();
      const compiler = new AutoMovieCompiler();
      try {
        const cold = compile(fresh, displacement);
        assert.deepEqual(cold.calls, [[0, 1], [0, 0.5, 1]]);
        const current = compile(live, displacement);
        assert.deepEqual(current.result, cold.result);
        assert.deepEqual(current.calls, i === 2 ? [] : cold.calls);
        assert.deepEqual(compile(live, displacement), { result: cold.result, calls: [] });
        // The compiler that everybody uses gives the watched motion.
        const staging = swing(displacement, false);
        assert.ok(compiler.replace([staging]).success);
        const common = compiler.staging.compile({ staging: staging.id });
        assert.ok(common.success);
        assert.deepEqual(common.value.motion, cold.result.value.motion);
      } finally {
        fresh.database.close();
        compiler.close();
      }
    }
  } finally {
    live.database.close();
  }
});

test.each([4, 8])("a late piece edit through the compiler rechecks one of %d prescribed tracks", (count) => {
  const ids = Array.from({ length: count }, (_, i) => "track" + i);
  const end = count * 2;
  const { staging, reads, schedule } = timeStaging({
    ...TRIAL_SETTING, id: "routes", end: atMoment("end"),
    bodies: ids.map((id) => placeBody(id, createBlockRig({
      id, mass: 1, half: { x: 0.1, y: 0.1, z: 0.1 }, sites: [],
    }))),
    statements: [
      momentAt("start", 0), momentAt("end", end),
      ...ids.map((id): IAutoMovieStagingPath => ({
        type: "path", id: id + "Path", during: spanOf(atMoment("start"), atMoment("end")), pace: { type: "eased" },
        course: {
          type: "points", in: TRIAL_WORLD, frame: onBody(id), attitude: { type: "free" },
          points: [{ place: { x: 0, y: 0, z: 0 } }, { place: { x: 0, y: 0, z: 1 } }],
        },
      })),
    ],
  });
  const place = (body: number, start: number, until: number, speed = 0): IAutoMovieStagedCurve => ({
    kind: "place", width: 3, times: Float64Array.of(start, until),
    coefficients: Float64Array.of(body, 0, 0, 0, 0, 0, 0, 0, 0, speed, 0, 0),
  });
  const pieces = ids.flatMap((_, body) =>
    Array.from({ length: end }, (__, start): IAutoMovieResolvedPieces => ({
      body, interval: { start, end: start + 1 }, holder: -1, coordinates: [], still: new Float64Array(),
      place: place(body, start, start + 1),
      attitude: {
        kind: "attitude", width: 4, times: Float64Array.of(start, start + 1),
        coefficients: Float64Array.of(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0),
      },
    })));
  const changed = pieces.map((piece) => piece.body === 0 && piece.interval.end === end
    ? { ...piece, place: place(0, end - 1, end, 1) } : piece);
  const bodies: number[] = [];
  const statements: number[] = [];
  const origins: number[] = [];
  let inParts = false;
  let slots = 0;
  // A value or a range reads c0 and c1 once each. A derivative reads
  // only c1 of those two, so their difference counts actual rate reads
  // even when the checker also bounds the curve without sampling it.
  // Every sample of a way reads its rate once, so this counts samples.
  const rates = ids.map(() => 0);
  const sampled = () => rates.splice(0, rates.length, ...ids.map(() => 0));
  const track = (body: number): IAutoMovieStagedCurve => {
    const curve = place(body, 0, end);
    const coefficients = new Proxy(curve.coefficients, {
      get(target, key) {
        if (inParts && (key === "1" || key === "0"))
          rates[body] = rates[body]! + (key === "1" ? 1 : -1);
        return Reflect.get(target, key, target);
      },
    });
    return { ...curve, get coefficients() { return inParts ? coefficients : curve.coefficients; } };
  };
  // Count accesses to the input list during the actual requirement walk.
  // The same offers and frames already have a prepared index.
  const wanted = new Proxy(ids.map((_, body) => ({
    statement: body + 2, target: 0, place: track(body), attitude: null,
  })), {
    get(target, name, receiver) {
      if (inParts && typeof name === "string" && /^\d+$/.test(name)) ++slots;
      return Reflect.get(target, name, receiver);
    },
  });
  const input: Checking.IProps = {
    staging, reads, schedule, wanted, interval: { start: 0, end }, pieces,
    clearances: [], masses: [], last: null,
  };
  const prepare = (): Checking.IPrepared => {
    const base = Checking.prepare(input);
    return {
      ...base,
      parts: (props, rig, statement) => {
        inParts = true;
        try {
          const wantedOf = Object.assign(
            (number: number, slot: number) => props.wantedOf(number, slot),
            {
              selected: props.wantedOf.selected,
              origin(number: number, slot: number) {
                origins.push(number);
                return props.wantedOf.origin(number, slot);
              },
            },
          );
          return base.parts({ ...props, wantedOf },
            (i) => { bodies.push(i); return rig(i); },
            (i) => { statements.push(i); return statement(i); });
        } finally {
          inParts = false;
        }
      },
    };
  };
  const prepared = prepare();
  /** How often a first look at a movement samples each body, and what it finds. */
  const lookFirst = (current: typeof pieces) => {
    const result = Checking.check({ ...input, pieces: current, prepared: prepare() });
    for (const trace of [bodies, statements, origins]) trace.length = 0;
    slots = 0;
    return { result, samples: sampled() };
  };
  const calls: string[] = [];
  const db = createDatabase({ observe: ({ type, name }) => {
    if (type === "service" && name === "stagingCompilation.check") calls.push(name);
  } });
  const register = registerPasses(AutoMovieCompilerRecording.create({ registry: db }));
  try {
    read(db, (context) => {
      const passes = register(context);
      let last: Checking.ILast | null = null;
      for (const [step, current] of [pieces, changed, changed, pieces].entries()) {
        const now = { ...input, pieces: current };
        const first = lookFirst(current);
        // A sound piece is read at its two ends and nowhere else. The
        // search for the miss reads more, on its own piece alone.
        const others = 2 * (end - 1);
        assert.deepEqual(first.samples.slice(1), ids.slice(1).map(() => 2 * end));
        assert.ok(current === changed ? first.samples[0]! > others + 2 : first.samples[0] === others + 2);
        const result: ReturnType<typeof passes.checkBase> = passes.checkBase("routes", { ...now, last, prepared });
        assert.ok(result.success);
        const samples = sampled();
        assert.deepEqual(samples, step === 0 ? first.samples : ids.map((_, body) =>
          step === 2 || body !== 0 ? 0 : first.samples[0]! - others));
        assert.deepEqual(result, first.result);
        assert.equal(calls.length, step + 1);
        assert.deepEqual(bodies.splice(0), step === 0 ? [...ids.keys()] : step === 2 ? [] : [0]);
        assert.deepEqual(statements.splice(0), step === 0 ? [...staging.statements.keys()] : step === 2 ? [] : [2]);
        const kept = step === 0 ? [] : ids.flatMap((_, body) =>
          body === 0 && step !== 2 ? [] : [body + 2]);
        assert.deepEqual(origins.splice(0).sort((a, b) => a - b), kept);
        assert.equal(slots, 0);
        // Which piece was sampled shows in the answers that are new.
        const rebuilt: [number, number][] = [];
        for (const body of ids.keys()) {
          const parts = (checked: Checking.IChecked) =>
            checked.answers.requirements.find((row) => row.asked?.name === `${body + 2}/0/`)!.parts!;
          const currentParts = parts(result.value);
          assert.equal(currentParts.length, end);
          if (last) {
            const old = parts(last.checked);
            for (const [i, part] of currentParts.entries())
              if (part !== old[i]) rebuilt.push([body, part.start]);
          }
          assert.equal(currentParts.at(-1)!.faults.length > 0, body === 0 && current === changed);
        }
        assert.deepEqual(rebuilt, step === 1 || step === 3 ? [[0, end - 1]] : []);
        last = { ...now, checked: result.value };
      }
    });
  } finally {
    db.close();
  }
});

/** The cart has come as many metres along its way. It drives 4 m in 4 s, evenly to both sides of the middle. */
const beyond = (metres: number): IAutoMovieStagingPredicate => ({
  type: "within", within: { least: metres },
  measure: { type: "distance", from: TRIAL_WORLD, to: onBody("cart"), along: { x: 0, y: 0, z: 1 } },
});
const comes = (id: string, metres: number, after?: string): IAutoMovieStagingStatement => ({
  type: "instant", id,
  at: { type: "event", that: beyond(metres), ...(after === undefined ? {} : { after: atMoment(after) }) },
});
const goes = (id: string, body: string, at: IAutoMovieInstantReference, x: number): IAutoMovieStagingStatement =>
  goalOnPlace(id, at, onBody(body), { x, y: 0, z: 0 });

/** The drive without its crate, with a second box 1 m to the other side. */
const stage = (statements: readonly IAutoMovieStagingStatement[]): IAutoMovieStaging => {
  const drive: IAutoMovieStaging = createDrive(statements);
  const rig = createBlockRig({ id: "other", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 2, sites: [] });
  return {
    ...drive,
    bodies: [
      ...drive.bodies.filter(({ id }) => id !== "crate"),
      placeBody("other", rig, { place: { position: { x: -1, y: 0, z: 0 }, rotation: TRIAL_ORIGIN.rotation } }, true),
    ],
  };
};

const numberOf = ({ timed }: Played, body: string): number => timed.staging.bodies.findIndex(({ id }) => id === body);
const entriesOf = (played: Played, body: string): readonly IAutoMovieResolvedPieces[] =>
  played.played.movement.pieces.filter((one) => one.body === numberOf(played, body));

/** The curves of a body up to a second. */
const upTo = (played: Played, body: string, second: number): readonly IAutoMovieResolvedPieces[] =>
  entriesOf(played, body)
    .filter(({ interval }) => interval.start < second)
    .map((one) => AutoMovieKinematicsMovementJoining.cut(one, { start: one.interval.start, end: Math.min(one.interval.end, second) }));

/** Metres along X at which a body is. */
const readX = (played: Played, body: string, second: number): number => {
  const entry = entriesOf(played, body).find(({ interval }) => interval.start < second && second <= interval.end);
  assert.ok(entry !== undefined && entry.place !== null, `${body} has no place at ${second} s.`);
  const place: Float64Array = new Float64Array(3);
  AutoMovieGeometryCubicPieceOperations.readStagedCurve(entry.place, second, "left", place);
  return place[0]!;
};

describe("A loose run across a cancellation", (): void => {
  /** Either the pin holds the block until the cut or a field pushes it as it falls. */
  function falling(held: boolean): IAutoMovieStaging {
    const rig = createBlockRig({ id: "block", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 2, sites: [] });
    const pin = { ...rig, id: "support", links: rig.links.map((link) => ({ ...link, solids: [] })) };
    const place = { position: { x: 0, y: 5, z: 0 }, rotation: TRIAL_ORIGIN.rotation };
    const when = spanOf(atMoment("begin"), atMoment("end"));
    return {
      ...TRIAL_SETTING, id: held ? "release" : "fall", end: atMoment("end"),
      bodies: [placeBody("stone", rig, { place }), placeBody("pin", pin, { place }, true)],
      statements: [
        momentAt("begin", 0), momentAt("cut", 0.5), momentAt("end", 1),
        {
          type: "group", id: "first", until: atMoment("cut"),
          statements: [held
            ? { type: "relation", id: "held", during: when, a: onBody("pin"), b: onBody("stone"), meet: "frames" }
            : {
                type: "influence", id: "push", when,
                law: { type: "field", on: { bodies: ["stone"] }, in: TRIAL_WORLD, even: { x: 0.1, y: 0, z: 0 } },
              }],
        },
      ],
    };
  }

  test("what it could meet begins anew only when it is pushed", (): void => {
    const base = falling(true);
    const rig = createBlockRig({ id: "block", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 2, sites: [] });
    const whole = spanOf(atMoment("begin"), atMoment("end"));
    // The stone floats until the cut. Then it falls onto the stand, or beside it.
    const legsOf = (x: number): Played["legs"] => {
      const place = { position: { x, y: 4.7, z: 0 }, rotation: TRIAL_ORIGIN.rotation };
      const pin = { ...rig, id: "support", links: rig.links.map((link) => ({ ...link, solids: [] })) };
      return playInLegs({
        ...base,
        bodies: [
          placeBody("stone", rig, { place: { position: { x: 0, y: 5, z: 0 }, rotation: TRIAL_ORIGIN.rotation } }),
          placeBody("pin", pin, { place }, true), placeBody("stand", rig, { place }),
        ],
        statements: [
          momentAt("begin", 0), momentAt("cut", 0.5), momentAt("end", 1),
          {
            type: "group", id: "first", until: atMoment("cut"),
            statements: [{
              type: "influence", id: "floats", when: whole,
              law: { type: "field", on: { bodies: ["stone"] }, in: TRIAL_WORLD, even: { x: 0, y: 9.80665, z: 0 } },
            }],
          },
          { type: "relation", id: "holds", during: whole, a: onBody("pin"), b: onBody("stand"), meet: "frames" },
          { type: "meeting", id: "lands", during: whole, a: { bodies: ["stand"] }, b: { bodies: ["stone"] }, law: { type: "solid", rebound: 0, friction: 0.5 } },
        ],
      }).legs.slice(1);
    };
    assert.deepEqual(legsOf(3), [{ second: 0.5, bodies: ["stone"] }]);
    assert.deepEqual(legsOf(0), [{ second: 0.5, bodies: ["stone"] }, { second: 0.5, bodies: ["stone", "stand"] }]);
  });

  test("a cut reports only the chosen intervals at the declared body, once and in order", (): void => {
    const db = createDatabase();
    try {
      const register = registerPasses(AutoMovieCompilerRecording.create({ registry: db }));
      const base = falling(false);
      const staging: IAutoMovieStaging = {
        ...base,
        bodies: [{ id: "absent", rig: { type: "reference", target: "rig", id: "absent" } }, ...base.bodies],
      };
      const calls: string[] = [];
      const result = read(db, (context) => {
        const services = register(context);
        const passes: AutoMovieKinematicsStepPlaying.IPasses = {
          ...services,
          simulateLoose: (unit, props) => {
            const played = services.simulateLoose(unit, props);
            assert.ok(played.success);
            const { start, end } = props.interval;
            const reason = `Played ${start} to ${end}`;
            calls.push(reason);
            const error = AutoMovieKinematicsFindingPlacing.write({
              kind: "undecided", segments: [], value: 1, expected: "One answer", reason, fix: "Resolve it.",
            });
            return {
              success: false, value: played.value, errors: [error, { ...error, value: 2 }, { ...error }],
              warnings: [{ ...error, kind: "missing", severity: "warning" }],
            };
          },
        };
        const compiled = compileStagingMotion({
          passes, staging, continues: null,
          rig: () => ({
            success: false, value: null,
            errors: [AutoMovieKinematicsFindingPlacing.write({
              kind: "reference", segments: [], value: "absent", reason: "Missing rig", expected: "A rig", fix: "Supply it.",
            })],
          }),
        });
        assert.ok(!compiled.success && compiled.value !== null);
        const { report, findings } = reportPlayed(passes, compiled.value);
        return { motion: compiled.value.motion, report, findings: [...AutoMovieKinematicsFindingPlacing.read(compiled), ...findings] };
      });
      const { motion, report, findings } = result;
      assert.deepEqual(calls, ["Played 0 to 1", "Played 0 to 0.5", "Played 0.5 to 1"]);
      assert.deepEqual(
        findings.filter(({ kind }) => kind === "reference").map(({ segments, reason }) => [segments, reason]),
        [
          [["bodies", 0, "rig"], "Missing rig"],
          [["bodies", 0, "rig"], 'The rig of "absent" was refused or not given. "absent" is left out.'],
        ],
      );
      assert.deepEqual(
        findings.filter(({ kind }) => kind !== "reference")
          .map(({ kind, severity, segments, reason, value }) => [kind, severity, segments, reason, value]),
        [
          ["missing", "error", ["bodies", 0, "start"], 'Nothing places "absent".', "absent"],
          ...calls.slice(1).flatMap((reason) => [1, 2].map((value) => ["undecided", "error", ["bodies", 1], reason, value])),
          ...calls.slice(1).map((reason) => ["missing", "warning", ["bodies", 1], reason, 1]),
        ],
      );
      assert.equal(report.motion, motion.digest);
      assert.deepEqual(motion.interval, { start: 0, end: 1 });
    } finally {
      db.close();
    }
  });

  test("both fresh and continued runs agree across compile, motion, report and loads", (): void => {
    for (const held of [true, false]) {
      const compiler = new AutoMovieCompiler();
      try {
        const declared = falling(held);
        const request = { staging: declared.id };
        assert.ok(compiler.replace([declared]).success);
        const compiled = compiler.staging.compile(request);
        const played = compiler.staging.motion(request);
        const report = compiler.staging.report(request);
        const prepared = compiler.staging.prepareLoads(request);
        assert.ok(compiled.success && played.success && report.success && prepared.success);
        for (const answer of [compiled, played, report, prepared]) assert.deepEqual(answer.warnings ?? [], []);
        assert.deepEqual(compiled.value.motion, played.value);
        assert.deepEqual(compiled.value.report, report.value);
        assert.equal(report.value.motion, played.value.digest);
        const { gravity, tolerance } = declared;
        for (const [second, side] of [[0.5, "left"], [0.5, "right"], [1, "left"]] as const) {
          const loads = compiler.staging.loads({ ...request, second, side });
          assert.ok(loads.success);
          assert.deepEqual(loads.warnings ?? [], []);
          assert.deepEqual(loads.value, prepared.value.read({ second, side }));
          const state = AutoMovieKinematicsMotionPlaying.state({ motion: played.value, second, side });
          assert.ok(state.success);
          const { sample } = state.value.bodies[0]!;
          assert.ok(sample.type === "present" && sample.velocities !== null);
          const elapsed = held ? second - 0.5 : second;
          near(sample.frames[1]!, 5 + gravity.y * elapsed * elapsed / 2, tolerance.distance, "height after release");
          const duration = played.value.interval.end - played.value.interval.start;
          near(sample.velocities[1]!, gravity.y * elapsed, tolerance.distance / duration, "vertical speed over the fall");
        }
      } finally {
        compiler.close();
      }
    }
  });
});

describe("A staging that is played from one decision to the next", (): void => {
  test("independent wanted edit in the last second of a ten second walk matches fresh sessions through undo", () => {
    const walk = stageLimbWalk("flat", "walk");
    const group = walk.statements[2]!;
    assert.ok(group.type === "group");
    const times = new Map<string, number>([
      ["start", 0.4], ["off1", 0.6], ["high1", 2.1], ["land1", 3.6],
      ["off2", 3.8], ["high2", 5.5], ["land2", 7.2],
      ["off3", 8.4], ["high3", 9.2], ["land3", 10],
    ] as const);
    const atHeight = (height: number): IAutoMovieStaging => ({
      ...walk,
      statements: [momentAt("begin", 0), momentAt("last", 10), {
        ...group,
        statements: group.statements.map((one) => {
          if (one.type === "instant") {
            const second = times.get(one.id);
            assert.notEqual(second, undefined);
            return momentAt(one.id, second!);
          }
          if (one.type !== "goal" || one.id !== "swing3") return one;
          return goalOnPlace("swing3", atMoment("high3"), onBody("a", "leftFoot"), { x: 2.1, y: height, z: 0.45 });
        }),
      }],
    });
    const request = { staging: walk.id };
    const capture = (session: AutoMovieCompiler) => {
      const compiled = session.staging.compile(request);
      assert.ok(compiled.value);
      const { motion, report } = compiled.value;
      assert.deepEqual(motion.interval, { start: 0, end: 10 });
      const swing = report.statements.find((one) => one.statement.path.join("/") === "walk/swing3");
      assert.ok(swing && swing.answers.length > 0);
      for (const answer of swing.answers) assert.deepEqual(answer.interval, { start: 9.2, end: 9.2 });
      const playback = AutoMovieKinematicsMotionPlaying.prepare({ motion });
      const loads = session.staging.prepareLoads(request);
      assert.ok(playback.success && loads.value);
      const reader = loads.value;
      const cuts = new Set<number>([0, ...times.values()]);
      for (const { second } of [...motion.events, ...motion.instants])
        if (second !== null) cuts.add(second);
      for (const curve of motion.curves)
        for (const second of curve.times)
          if (second >= 0 && second <= 10) cuts.add(second);
      for (const { interval } of [...motion.orders, ...motion.relations]) {
        cuts.add(interval.start);
        cuts.add(interval.end);
      }
      const sample = () => [...cuts].sort((a, b) => a - b).flatMap((second) =>
        (["left", "right"] as const).map((side) => {
          const props = { second, side, rates: true } as const;
          // A reader can lend a view until its next call.
          return structuredClone({ motion: playback.value.read(props), loads: reader.read(props) });
        }));
      return {
        compiled, preparation: [{ ...playback, value: null }, { ...loads, value: null }],
        samples: sample(), sample,
      };
    };
    const session = new AutoMovieCompiler();
    const history: ReturnType<typeof capture>[] = [];
    try {
      for (const height of [0.14, 0.17, 0.14]) {
        const declaration = atHeight(height);
        const published = history.length ? session.update(declaration) : session.add(declaration);
        assert.ok(published.success);
        const current = capture(session);
        const fresh = new AutoMovieCompiler();
        try {
          assert.ok(fresh.add(structuredClone(declaration)).success);
          const expected = capture(fresh);
          assert.deepEqual(current.compiled, expected.compiled);
          assert.deepEqual(current.preparation, expected.preparation);
          assert.deepEqual(current.samples, expected.samples);
        } finally {
          fresh.close();
        }
        for (const prior of history) assert.deepEqual(prior.sample(), prior.samples);
        history.push(current);
      }
      assert.notDeepEqual(history[0]!.samples, history[1]!.samples);
      assert.deepEqual(history[0]!.samples, history[2]!.samples);
    } finally {
      session.close();
    }
    for (const prior of history) assert.deepEqual(prior.sample(), prior.samples);
  });

  test("independent wanted edit lends only solve candidates after a declaration tail changes", () => {
    const first = stage([goes("first", "box", atMoment("end"), 1.3)]);
    const second = { ...first, statements: [...first.statements, goes("second", "other", atMoment("end"), -1.4)] };
    const db = createDatabase();
    const register = registerPasses(AutoMovieCompilerRecording.create({ registry: db }));
    const run = (
      staging: IAutoMovieStaging,
      edition: readonly IEditionLeg[],
      mode: "none" | "all" | "components",
      session = { db, register },
    ) =>
      read(session.db, (context) => {
        const passes = session.register(context);
        const opened = AutoMovieKinematicsStagingOpening.read({ passes, staging, rig: () => assert.fail("Every rig is inline.") });
        assert.ok(opened.success);
        let plays = 0;
        const given = playLegs({
          passes, edition,
          read: () => ({ success: true, value: opened.value }),
          play: (asked, seen) => {
            ++plays;
            if (mode === "none") assert.deepEqual(seen, []);
            else {
              const earlier = edition[0]!.looks;
              assert.ok(earlier.length > 0);
              if (mode === "all") assert.equal(seen, earlier);
              else {
                assert.equal(seen.length, earlier.length);
                assert.ok(earlier.some(({ looks }) => looks.size > 0));
                for (const [index, { looks, solved }] of seen.entries()) {
                  assert.equal(looks.size, 0);
                  assert.equal(solved.componentsOnly, true);
                  assert.equal(solved.targets, earlier[index]!.solved.targets);
                  assert.equal(solved.spans, earlier[index]!.solved.spans);
                  assert.deepEqual(solved.folds, []);
                  assert.equal(solved.worlds, undefined);
                }
              }
            }
            return playLeg(asked, seen);
          },
          write: (timed, movement, loose) => AutoMovieKinematicsMovementWriting.write(timed, movement, { name: staging.id, loose }),
          draft: (timed, movement, loose) => AutoMovieKinematicsMovementWriting.write(timed, movement, { name: null, loose }),
        });
        assert.ok(given.success);
        assert.equal(plays, 1);
        return given.value;
      });
    const cold = (staging: IAutoMovieStaging) => {
      const current = createDatabase();
      try {
        return run(staging, [], "none", {
          db: current, register: registerPasses(AutoMovieCompilerRecording.create({ registry: current })),
        });
      } finally {
        current.close();
      }
    };
    try {
      const old = run(first, [], "none");
      const added = run(second, old.legs, "components");
      const fresh = cold(second);
      assert.deepEqual(added.motion, fresh.motion);
      assert.deepEqual(added.findings, fresh.findings);
      assert.deepEqual(added.played.checked.violations, fresh.played.checked.violations);
      assert.deepEqual(added.played.checked.untested, fresh.played.checked.untested);
      const undone = run(first, added.legs, "components");
      assert.deepEqual(undone.motion, old.motion);
      assert.deepEqual(undone.findings, old.findings);
      assert.deepEqual(undone.played.checked.violations, old.played.checked.violations);
      assert.deepEqual(undone.played.checked.untested, old.played.checked.untested);
      assert.deepEqual(run(first, old.legs, "all").motion, old.motion);
      const swapped = { ...first, bodies: [...first.bodies].reverse() };
      assert.deepEqual(run(swapped, old.legs, "none").motion, cold(swapped).motion);
      const moved = { ...second, statements: [second.statements.at(-1)!, ...first.statements] };
      assert.deepEqual(run(moved, added.legs, "none").motion, cold(moved).motion);
    } finally {
      db.close();
    }
  });

  const plain: Played = playInLegs(stage([]));

  test("a forward draft keeps the preceding piece and leaves the full movement intact", () => {
    const { timed, played: { movement } } = plain;
    const pieces = movement.pieces.flatMap((piece) =>
      [0, 1, 2, 3].map((start) => AutoMovieKinematicsMovementJoining.cut(piece, { start, end: start + 1 })),
    );
    const result = draftWindow(timed, pieces, 3);
    assert.ok(result);
    assert.equal(result.timed.schedule.seconds[0], 2);
    assert.equal(timed.schedule.seconds[0], 0);
    assert.deepEqual(result.pieces, pieces.filter((piece) => piece.interval.start >= 2));
    const writes: number[][] = [];
    const draft = keepDraft((at, value, loose, end) => {
      writes.push([at.schedule.seconds[0]!, end ?? at.schedule.seconds[1]!, value.pieces.length]);
      return AutoMovieKinematicsMovementWriting.write(at, value, { name: null, loose, ...(end === undefined ? {} : { end }) });
    });
    const divided = { ...movement, pieces };
    const short = draft(timed, divided, [], 3.5, 3);
    assert.ok(short.success && short.value);
    assert.equal(draft(timed, divided, [], 3.5, 3), short);
    const longer = draft(timed, divided, [], 4, 3);
    const whole = draft(timed, divided, [], 4);
    assert.ok(longer.success && longer.value && whole.success && whole.value);
    assert.deepEqual(writes, [[2, 3.5, result.pieces.length], [2, 4, result.pieces.length], [0, 4, pieces.length]]);
    for (const second of [3, 3.25, 3.5, 4])
      for (const side of ["left", "right"] as const) {
        const expected = AutoMovieKinematicsMotionPlaying.state({ motion: whole.value, second, side });
        assert.ok(expected.success);
        assert.deepEqual(AutoMovieKinematicsMotionPlaying.state({ motion: longer.value, second, side }), expected);
        if (second < 3.5 || (second === 3.5 && side === "left"))
          assert.deepEqual(AutoMovieKinematicsMotionPlaying.state({ motion: short.value, second, side }), expected);
      }
    assert.equal(draftWindow(timed, pieces, 0), null);
    assert.equal(draftWindow(timed, pieces.map((piece, i) => i ? piece : { ...piece, holder: 1 }), 3), null);
    assert.equal(draftWindow(timed, movement.pieces, 3), null);
  });
  const half: readonly IAutoMovieStagingStatement[] = [comes("half way", 2)];
  const far: Played = playInLegs(stage([...half, goes("reaches", "box", atMoment("half way", 1), 3)]));
  const event: number = far.legs[1]!.second;

  test("one that decides nothing has one leg, in which every body begins", (): void => {
    assert.deepEqual(plain.legs, [{ second: -Infinity, bodies: ["cart", "box", "other"] }]);
  });

  test("an event ends the leg, and only the body that it concerns begins anew", (): void => {
    near(event, 2, 0.005, "the middle of the way");
    assert.deepEqual(far.legs.slice(1), [{ second: event, bodies: ["box"] }]);
  });

  test("what follows on the event is reached", (): void => {
    near(readX(far, "box", event + 1), 3, 1e-4, "the place of the box");
    assert.deepEqual(far.findings, []);
  });

  test("the movement before an event has the same bits whatever follows it", (): void => {
    const close: Played = playInLegs(stage([...half, goes("reaches", "box", atMoment("half way", 0.5), 1.5)]));
    assert.equal(close.legs[1]!.second, event);
    for (const body of ["cart", "box", "other"]) assert.deepEqual(upTo(close, body, event), upTo(far, body, event));
  });

  test("a body that nothing concerns has the bits of the staging without the event", (): void => {
    for (const body of ["cart", "other"]) assert.deepEqual(entriesOf(far, body), entriesOf(plain, body));
  });

  test("events at one second end one leg, in whatever order they are written", (): void => {
    const [a, b] = [comes("a", 2), comes("b", 2)];
    const follow = [goes("one", "box", atMoment("a", 1), 2), goes("two", "other", atMoment("b", 1), -2)];
    const [first, second] = [playInLegs(stage([a, b, ...follow])), playInLegs(stage([b, a, ...follow]))];
    assert.deepEqual(first.legs, second.legs);
    assert.deepEqual(first.legs[1]!.bodies, ["box", "other"]);
    for (const body of ["cart", "box", "other"]) assert.deepEqual(entriesOf(first, body), entriesOf(second, body));
  });

  test("ten events that each wait for the one before make eleven legs", (): void => {
    const names: readonly string[] = Array.from({ length: 10 }, (_, index) => `event ${index}`);
    const played: Played = playInLegs(stage(names.map((id, index) => comes(id, 0.35 * (index + 1), names[index - 1]))));
    assert.equal(played.legs.length, 11);
    assert.ok(played.legs.every(({ second }, index) => index === 0 || second > played.legs[index - 1]!.second));
    // Nothing follows on them, so nobody begins anew.
    assert.deepEqual(played.legs.slice(1).map(({ bodies }) => bodies), names.map(() => []));
    assert.deepEqual(played.played.movement.pieces, plain.played.movement.pieces);
  });

  test("a choice reads the original rig again when a later body repeats its name", (): void => {
    const drive = stage([{
      type: "choice", id: "chooses", at: atMoment("half"),
      groups: [{ id: "far", when: beyond(1), statements: [goes("reaches", "box", atMoment("half", 1), 2)] }],
    }]);
    const [cart, box, other] = drive.bodies;
    const duplicate = { ...other!, id: "cart" };
    const staging = { ...drive, bodies: [cart!, duplicate, box!, other!] };
    const db = createDatabase();
    try {
      const register = registerPasses(AutoMovieCompilerRecording.create({ registry: db }));
      const readings: string[][] = [];
      const compiled = read(db, (context) => {
        const original = register(context);
        return compileStagingMotion({
          staging, continues: null, rig: () => assert.fail("All rigs are inline."),
          passes: {
            ...original,
            readStaging(unit, props) {
              const result = original.readStaging(unit, props);
              assert.ok(result.value);
              readings.push(result.value.bodies.map(({ rig }) => rig.rig.id));
              return result;
            },
          },
        });
      });
      assert.ok(!compiled.success && compiled.value !== null);
      assert.deepEqual(readings, [["cart", "box", "other"], ["cart", "box", "other"]]);
      assert.deepEqual(compiled.errors.filter(({ kind }) => kind === "duplicate").map(({ segments }) => segments),
        [["bodies", 1, "id"]]);
      assert.deepEqual(compiled.value.motion.bodies.map(({ id }) => id), ["cart", "box", "other"]);
    } finally {
      db.close();
    }
  });

  test("a choice takes its group when its moment comes, and nothing of it happens before", (): void => {
    const choice: IAutoMovieStagingStatement = {
      type: "choice", id: "chooses", at: atMoment("half"),
      groups: [
        { id: "far", when: beyond(1), statements: [goes("reaches", "box", atMoment("half", 1), 2)] },
        { id: "near", statements: [goes("stays", "other", atMoment("half", 1), 0)] },
      ],
    };
    const played: Played = playInLegs(stage([choice]));
    assert.deepEqual(played.legs.slice(1), [{ second: 2, bodies: ["box"] }]);
    assert.deepEqual(upTo(played, "box", 2), upTo(plain, "box", 2));
    near(readX(played, "box", 3), 2, 1e-4, "the place of the taken group");
    assert.deepEqual(entriesOf(played, "other"), entriesOf(plain, "other"));
  });

  test("what an event calls off is played up to it as if it were not called off", (): void => {
    const statements = (until: string | null): readonly IAutoMovieStagingStatement[] => [
      ...half,
      {
        type: "group", id: "called", statements: [goes("reaches", "box", atMoment("end"), 3)],
        ...(until === null ? {} : { until: atMoment(until) }),
      },
    ];
    const [whole, cut] = [playInLegs(stage(statements(null))), playInLegs(stage(statements("half way")))];
    assert.deepEqual(upTo(cut, "box", event), upTo(whole, "box", event));
    assert.deepEqual(cut.legs[1]!.bodies, ["box"]);
  });

  test("preparePlannedHorizon scans static choices/cycles/durations once per leg while playLegs still re-evaluates dynamic events per step (Rank #5)", (): void => {
    const choice: IAutoMovieStagingStatement = {
      type: "choice",
      id: "chooses",
      at: atMoment("half"),
      groups: [
        { id: "far", when: beyond(1), statements: [goes("reaches", "box", atMoment("half", 1), 2)] },
        { id: "near", statements: [goes("stays", "other", atMoment("half", 1), 0)] },
      ],
    };
    const db = createDatabase();
    try {
      const register = registerPasses(AutoMovieCompilerRecording.create({ registry: db }));
      read(db, (context) => {
        const passes = register(context);
        const opened = AutoMovieKinematicsStagingOpening.read({
          passes,
          staging: stage([choice]),
          rig: () => { throw new Error("inline rigs only"); },
        });
        assert.ok(opened.success);
        const baseStaging = opened.value.staging;

        // Wrap static collections with counting getters to prove `preparePlannedHorizon` reads them ONCE
        // across repeated per-step `read()` calls while a plan that is made anew answers the same.
        let choiceReads: number = 0;
        let cycleReads: number = 0;
        let durationReads: number = 0;
        const instrumented = Object.create(baseStaging) as typeof baseStaging;
        Object.defineProperties(instrumented, {
          choices: { enumerable: true, get() { ++choiceReads; return baseStaging.choices; } },
          cycles: { enumerable: true, get() { ++cycleReads; return baseStaging.cycles; } },
          durations: { enumerable: true, get() { ++durationReads; return baseStaging.durations; } },
        });
        const leg: AutoMovieKinematicsStepPlaying.ILeg = {
          second: -Infinity,
          by: null,
          decided: [],
          passed: new Map(),
          curved: new Map(),
          locks: [],
        };
        const plan = preparePlannedHorizon({ staging: instrumented, leg, horizon: 10 });
        assert.equal(choiceReads, 1);
        assert.equal(cycleReads, 1);
        assert.equal(durationReads, 1);

        const seconds = Float64Array.from(baseStaging.moments, (_, i) => (i === 1 ? 4 : i));
        const timed = {
          staging: baseStaging,
          schedule: { seconds, phases: [] },
        } as unknown as Pick<AutoMovieKinematicsStepPlaying.ITimed, "staging" | "schedule">;

        for (let step: number = 0; step < 10; ++step) {
          const got = plan.read({ timed, cut: null });
          const expected = preparePlannedHorizon({ staging: baseStaging, leg, horizon: 10 }).read({ timed, cut: null });
          assert.deepEqual(got, expected);
          assert.equal(got.hasDynamic, false);
        }
        // Zero additional scans of static collections during all 10 per-step reads!
        assert.equal(choiceReads, 1);
        assert.equal(cycleReads, 1);
        assert.equal(durationReads, 1);

        // End-to-end playLegs guard: static choice leg skips draft on repeated `ends` calls,
        // while a leg with an event drafts each state once, however often its end is asked.
        for (const [label, stmts, expectDrafts] of [
          ["static-choice", [choice], false],
          ["dynamic-event", [...half, goes("reaches", "box", atMoment("half way", 1), 3)], true],
        ] as const) {
          const currentStage = stage(stmts);
          const declared = AutoMovieKinematicsStagingOpening.read({
            passes,
            staging: currentStage,
            rig: () => { throw new Error("inline rigs only"); },
          });
          assert.ok(declared.success);
          const rigs = Object.fromEntries(declared.value.staging.bodies.map(({ id, rig }) => [id, rig]));
          const readLeg = (
            decided: readonly IAutoMovieResolvedDecision[],
          ): IAutoMovieStagingResult<AutoMovieKinematicsStepPlaying.ILegRead> => {
            if (decided.length === 0) return { success: true, value: declared.value };
            const again = passes.readStaging(`${label}/${decided.length}`, { staging: currentStage, rigs, decided });
            assert.ok(again.success);
            const foundReads = passes.findReads(`${label}/${decided.length}`, { staging: again.value });
            assert.ok(foundReads.success);
            return { success: true, value: { staging: again.value, reads: foundReads.value } };
          };
          let inEnds: boolean = false;
          let endsDrafts: number = 0;
          let extraEndsCalls: number = 0;
          const legResult = playLegs({
            passes,
            read: readLeg,
            edition: [],
            play: (asked) =>
              playLeg({
                ...asked,
                ends: (state) => {
                  inEnds = true;
                  try {
                    const first = asked.ends(state);
                    const second = asked.ends(state);
                    const third = asked.ends(state);
                    ++extraEndsCalls;
                    assert.equal(second, first, `${label} repeated ends mismatch`);
                    assert.equal(third, first, `${label} repeated ends mismatch`);
                    return first;
                  } finally {
                    inEnds = false;
                  }
                },
              }),
            write: (t, m, l, end) =>
              AutoMovieKinematicsMovementWriting.write(t, m, { name: currentStage.id, loose: l, ...(end === undefined ? {} : { end }) }),
            draft: (t, m, l, end) => {
              if (inEnds) ++endsDrafts;
              return AutoMovieKinematicsMovementWriting.write(t, m, { name: null, loose: l, ...(end === undefined ? {} : { end }) });
            },
          });
          assert.ok(legResult.success);
          assert.ok(extraEndsCalls > 0);
          if (!expectDrafts) assert.equal(endsDrafts, 0);
          else assert.ok(endsDrafts > 0 && endsDrafts <= extraEndsCalls, `${endsDrafts} drafts of ${extraEndsCalls} states`);
        }
      });
    } finally {
      db.close();
    }
  });
});

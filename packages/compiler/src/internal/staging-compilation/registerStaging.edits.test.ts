import type {
  IAutoMovieResolvedPieces,
  IAutoMovieRig,
  IAutoMovieStagedCurve,
  IAutoMovieStaging,
  IAutoMovieStagingPath,
  IAutoMovieStagingStatement,
} from "@automovie/interface";
import {
  AutoMovieKinematicsBaseChecking,
  AutoMovieKinematicsMotionPlaying,
  type AutoMovieKinematicsStagingPlaying,
} from "@automovie/kinematics";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { test } from "vitest";

import { AutoMovieCompiler } from "../../AutoMovieCompiler";
import { AutoMovieCompilerRecording } from "../../services/AutoMovieCompilerRecording";
import { AutoMovieCompilerStagingCompilation } from "../../services/AutoMovieCompilerStagingCompilation";
import { createDatabase } from "../records/createDatabase";
import { versionOf } from "../records/versionOf";
import { read } from "../test/read";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { atMoment } from "../test/trial/atMoment";
import { baseOf } from "../test/trial/baseOf";
import { createBlockRig } from "../test/trial/createBlockRig";
import { createLimbWalker } from "../test/trial/createLimbWalker";
import { createReachRig } from "../test/trial/createReachRig";
import { createRowRig } from "../test/trial/createRowRig";
import { goalOnPlace } from "../test/trial/goalOnPlace";
import { meetAt } from "../test/trial/meetAt";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { offsetFrom } from "../test/trial/offsetFrom";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { placeGround } from "../test/trial/placeGround";
import { spanOf } from "../test/trial/spanOf";
import { stageLimbWalk } from "../test/trial/stageLimbWalk";
import { timeStaging } from "../test/trial/timeStaging";
import { watchStaging } from "../test/watchStaging";
import { registerPasses } from "./registerPasses";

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
  const input: AutoMovieKinematicsBaseChecking.IProps = {
    staging, reads, schedule, wanted, interval: { start: 0, end }, pieces,
    clearances: [], masses: [], last: null,
  };
  const prepare = (): AutoMovieKinematicsBaseChecking.IPrepared => {
    const base = AutoMovieKinematicsBaseChecking.prepare(input);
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
    const result = AutoMovieKinematicsBaseChecking.check({ ...input, pieces: current, prepared: prepare() });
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
      let last: AutoMovieKinematicsBaseChecking.ILast | null = null;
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
          const parts = (checked: AutoMovieKinematicsBaseChecking.IChecked) =>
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
        // `held: false` declares an explicit field influence (physics flight); `held: true`
        // releases without any influence so pure animation holds the stone at its 5 m start height.
        const expectedY = held ? 5 : 5 + gravity.y * second * second / 2;
        const expectedVy = held ? 0 : gravity.y * second;
        near(sample.frames[1]!, expectedY, tolerance.distance, "height after release");
        const duration = played.value.interval.end - played.value.interval.start;
        near(sample.velocities[1]!, expectedVy, tolerance.distance / duration, "vertical speed");
      }
    } finally {
      compiler.close();
    }
  }
});

test("two walkers reach the same final distance after a local edit and a fresh compilation", () => {
  const people = ["person-0", "person-1"];
  const rig = createLimbWalker("flat");
  const mass = createBlockRig({
    id: "weight", half: { x: 0.04, y: 0.04, z: 0.04 }, mass: 1, sites: [],
  }).links[0]!.mass;
  const body = { ...rig, links: rig.links.map((link) => ({ ...link, mass })) };
  const place = (x: number, y: number, z: number) => ({ ...TRIAL_ORIGIN, position: { x, y, z } });
  function pair(distance: number): IAutoMovieStaging {
    const statements: IAutoMovieStagingStatement[] = [momentAt("last", 2.85)];
    for (const [i, id] of people.entries()) {
      const x = i * 1.5;
      const step = (i ? distance : 1.25) / 3;
      const z = (n: number) => Math.max(0, Math.min(3, n)) * step;
      const foot = (n: number) => n % 2 ? "left" : "right";
      const lateral = (n: number) => x + (n % 2 ? 0.1 : -0.1);
      const beats: IAutoMovieStagingStatement[] = [momentAt("begin", 0), momentAt("stands", 2.729)];
      const level = (at: string, n: number) => {
        const half = (z(n) - z(n - 1)) / 2;
        return { at: atMoment(at), place: place(x, Math.sqrt(0.8 ** 2 - half ** 2) - 0.8, z(n) - half) };
      };
      const keys = [level("begin", 0)];
      for (let n = 1; n <= 4; ++n) {
        const off = 0.35 + (n - 1) * 0.55;
        beats.push(momentAt("off" + n, off), momentAt("high" + n, off + 0.2145),
          momentAt("land" + n, off + 0.429),
          goalOnPlace("swing" + n, atMoment("high" + n), onBody(id, foot(n) + "Foot"),
            { x: lateral(n), y: 0.17, z: (z(n - 2) + z(n)) / 2 }));
        keys.push(level("off" + n, n - 1), level("land" + n, n));
      }
      keys.push(level("stands", 4));
      beats.push(baseOf("travel", id, spanOf(atMoment("begin"), atMoment("stands")), [], {
        root: { in: TRIAL_WORLD, keys },
      }));
      let touch = 0;
      // The flat test rig's ball and sole have the same origin.
      for (let n = -1; n <= 4; ++n) {
        const start = n <= 0 ? "begin" : "land" + n;
        const contact = (from: string, to: string | null, site: string) => beats.push({
          ...meetAt("touch" + touch++, spanOf(atMoment(from), to ? atMoment(to) : null),
            offsetFrom(onBody("ground", "floor"), { x: lateral(n), y: 0, z: z(n) }),
            onBody(id, foot(n) + site)),
          friction: 0.8,
        });
        if (n >= 0 && n <= 2) {
          const transfer = "high" + (n + 1);
          contact(start, transfer, "Sole");
          contact(transfer, "off" + (n + 2), "Ball");
        } else contact(start, n < 0 ? "off1" : null, "Sole");
      }
      beats.push(goalOnPlace("standsRoot", atMoment("stands"), onBody(id), {
        x,
        y: 0,
        z: i ? distance : 1.25,
      }));
      statements.push({ type: "group", id: id + "Walks", statements: beats });
    }
    return {
      ...TRIAL_SETTING, id: "pair", end: atMoment("last"), statements,
      tolerance: { distance: 0.001, angle: 0.5, time: 0.001 },
      bodies: [placeGround(), ...people.map((id, i) => placeBody(id, body, { place: place(1.5 * i, 0, 0) }))],
    };
  }
  const times = Array.from({ length: 172 }, (_, i) => i / 60);
  const seeks = times.map((second, i) => ({ second, key: createHash("sha256").update("307:" + i).digest("hex") }))
    .sort((a, b) => a.key < b.key ? -1 : 1);
  function open() {
    const work: string[] = [];
    let group = "";
    const session = watchStaging({
      asked(name, unit) {
        work.push([name, "ask", group, unit].join("/"));
      },
      observe({ name, type }) {
        if (name.startsWith("stagingCompilation.")) work.push([name, type, group].join("/"));
      },
      watch: (passes) => ({
        solvePose(unit, props) {
          const before = group;
          group = props.part.unknowns.map(({ body }) => props.staging.bodies[body]!.id).join(",");
          try {
            return passes.solvePose(unit, props);
          } finally {
            group = before;
          }
        },
        moveMass(unit, props) {
          const before = group;
          group = props.groups.map((part) => Array.from(part.bodies, (b) => b ? people[b - 1] : "ground").join(",")).join("+");
          try {
            return passes.moveMass(unit, props);
          } finally {
            group = before;
          }
        },
      }),
    });
    const { database } = session;
    return {
      close: () => database.close(),
      capture(stage: IAutoMovieStaging) {
        work.length = 0;
        assert.ok(database.submit("", [stage]).success);
        const answer = read(database, (context) => session.compile(context, { id: stage.id, scope: [], continues: null }));
        assert.ok(answer.value, JSON.stringify(answer.success ? [] : answer.errors));
        const { motion } = answer.value;
        const playback = AutoMovieKinematicsMotionPlaying.prepare({ motion });
        assert.ok(playback.success);
        for (const id of people)
          assert.equal(motion.relations.filter((row) => row.statement.path[0] === id + "Walks").length, 9);
        const samples = seeks.map(({ second }) => (["left", "right"] as const).map((side) =>
          structuredClone(playback.value.read({ second, side, rates: true }))));
        const counts = new Map<string, number>();
        for (const event of work) {
          const [name, type, actor] = event.split("/");
          if (name !== "stagingCompilation.pose" && name !== "stagingCompilation.mass") continue;
          const key = [name, type, actor].join("/");
          counts.set(key, (counts.get(key) ?? 0) + 1);
        }
        return { answer, samples, work: work.slice(), counts: Object.fromEntries(counts) };
      },
    };
  }
  const live = open();
  const fresh = open();
  try {
    const first = live.capture(pair(1.25));
    const edited = live.capture(pair(1.3));
    const expected = fresh.capture(pair(1.3));
    const undo = live.capture(pair(1.25));
    const compare = (actual: typeof edited, reference: typeof expected) => {
      let index = 0;
      while (index < reference.work.length && actual.work[index] === reference.work[index]) ++index;
      const diagnostic = JSON.stringify({
        index, actual: actual.work.slice(Math.max(0, index - 1), index + 2),
        reference: reference.work.slice(Math.max(0, index - 1), index + 2),
        counts: [actual.counts, reference.counts],
      });
      assert.deepEqual(actual.answer, reference.answer, diagnostic);
      assert.deepEqual(actual.samples, reference.samples, diagnostic);
    };
    compare(edited, expected);
    compare(undo, first);
    for (const [i, id] of people.entries()) {
      const pose = (rows: string[]) => rows.filter((row) => row === "stagingCompilation.pose/execute/" + id).length;
      assert.ok(pose(expected.work) > 0, id);
      assert.ok(pose(edited.work) <= pose(expected.work), id);
      const end = edited.samples[seeks.findIndex(({ second }) => second === 2.85)]![0]!.bodies[i + 1];
      assert.ok(end?.type === "present");
      near(end.frames[2]!, i ? 1.3 : 1.25, 0.005, id + " finish");
    }
  } finally {
    live.close();
    fresh.close();
  }
});

test("a walk reuses the declaration proof for parts selected from its bodies and statements", () => {
  const { compile, database } = watchStaging({});
  const describe = Object.getOwnPropertyDescriptor;
  try {
    const walk = stageLimbWalk("flat", "walk");
    assert.ok(database.submit("", [walk]).success);
    const declared = [...database.snapshot("")!.roots.values()].find(({ node }) => node.id === walk.id)?.node.immutable;
    assert.ok(declared && declared.size);
    let reads = 0;
    Object.getOwnPropertyDescriptor = (item: object, key: PropertyKey) => {
      if (declared.has(item)) ++reads;
      return describe(item, key);
    };
    const answer = read(database, (context) => compile(context, { id: walk.id, scope: [], continues: null }));
    Object.getOwnPropertyDescriptor = describe;
    assert.ok(answer.value);
    assert.equal(reads, 0);
  } finally {
    Object.getOwnPropertyDescriptor = describe;
    database.close();
  }
});

test("the poses of a walk keep one detached staging per distinct solve scope", () => {
  const db = createDatabase();
  const operations = AutoMovieCompilerStagingCompilation.open({
    records: AutoMovieCompilerRecording.create({ registry: db }),
    rig: () => assert.fail("Every rig is stated in place."),
  });
  try {
    const staging = stageLimbWalk("flat", "walk");
    let copies = 0;
    const descriptor = Object.getOwnPropertyDescriptor;
    Object.getOwnPropertyDescriptor = (item: object, name: PropertyKey) => {
      if (name === "moments" && Object.hasOwn(item, "staging")) ++copies;
      return descriptor(item, name);
    };
    try {
      assert.ok(read(db, (context) => operations.motion(context, { staging })).value);
    } finally {
      Object.getOwnPropertyDescriptor = descriptor;
    }
    const records = [...db.store.records.values(), ...[...db.store.beside.values()].flatMap((set) => [...set])];
    const poses = records.filter((record) => record.query.name === "stagingCompilation.pose");
    const scopes = poses.map((record) => (record.key.input as { props: { staging: object } }).props.staging);
    const distinct = new Set(scopes.map((scope) => versionOf(scope, db.store))).size;
    const held = new Set(scopes).size;
    const played = records.find((record) => record.query.name === "stagingCompilation.played")!.answer!.value as AutoMovieKinematicsStagingPlaying.IPlayed;
    assert.ok(poses.length > distinct);
    assert.ok(copies < poses.length);
    assert.ok(played.legs?.length);
    assert.equal(played.reportBasis.type, "played");
    for (const { timed } of [played.reportBasis, ...played.legs]) {
      for (const key of [
        "passes", "replay", "names", "weights", "targetBodies", "rated", "jointIndex", "roots", "impacts",
      ])
        assert.equal(Object.hasOwn(timed, key), false, key);
    }
    assert.equal(held, distinct);
    assert.ok(db.memory().retained > 0);
    // A later report must still have the solved inputs of the original walk.
    const deferred = read(db, (context) => operations.report(context, { staging }));
    assert.ok(deferred.value && deferred.value.statements.length > 0);
    const fresh = watchStaging({});
    try {
      const full = read(fresh.database, (context) =>
        fresh.compile(context, { staging: structuredClone(staging) }));
      assert.ok(full.value);
      assert.deepEqual(deferred, { ...full, value: full.value.report });
    } finally {
      fresh.database.close();
    }
  } finally {
    db.close();
  }
  assert.equal(db.memory().retained, 0);
});

test("owns and encodes the walk only once per change of its last step", () => {
  const walk = stageLimbWalk("flat", "walk");
  const group = walk.statements[2]!;
  assert.equal(group.type, "group");
  const changed: IAutoMovieStaging = {
    ...walk,
    statements: [walk.statements[0]!, walk.statements[1]!, {
      ...group,
      statements: group.statements.map((one) => one.type === "goal" && one.id === "swing3"
        ? goalOnPlace("swing3", atMoment("high3"), onBody("a", "leftFoot"), { x: 2.1, y: 0.17, z: 0.45 })
        : one),
    }],
  };
  using session = new AutoMovieCompiler();
  const played = (item: object) => Object.hasOwn(item, "unit") &&
    Object.hasOwn(item, "continues") && Object.hasOwn(item, "staging");
  const keys = Object.keys;
  const describe = Object.getOwnPropertyDescriptor;
  const measure = (declaration: IAutoMovieStaging) => {
    let encoded = 0;
    let owned = 0;
    Object.keys = (item: object) => {
      if (played(item)) ++encoded;
      return keys(item);
    };
    Object.getOwnPropertyDescriptor = (item: object, key: PropertyKey) => {
      if (key === "staging" && played(item)) ++owned;
      return describe(item, key);
    };
    try {
      const compiled = session.staging.compile({ staging: declaration.id });
      assert.ok(compiled.value);
      return { compiled, motion: compiled.value.motion, counts: [owned, encoded] };
    } finally {
      Object.keys = keys;
      Object.getOwnPropertyDescriptor = describe;
    }
  };
  assert.ok(session.add(walk).success);
  const cold = measure(walk);
  const repeat = measure(walk);
  assert.ok(session.update(changed).success);
  const edit = measure(changed);
  assert.ok(session.update(walk).success);
  const undo = measure(walk);
  assert.deepEqual(repeat.compiled, cold.compiled);
  assert.notDeepEqual(edit.motion, cold.motion);
  assert.deepEqual(undo.compiled, cold.compiled);
  const runs = [cold, repeat, edit, undo];
  assert.deepEqual(runs.map((run) => run.counts), [[1, 1], [0, 0], [1, 1], [0, 1]]);
});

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
    const { value: compiled, dependency } = session.trace(() => session.staging.compile(request));
    assert.ok(dependency.complete && dependency.digest);
    assert.ok(compiled.value);
    const { motion, report } = compiled.value;
    assert.deepEqual(motion.interval, { start: 0, end: 10 });
    const swung = report.statements.find((one) => one.statement.path.join("/") === "walk/swing3");
    assert.ok(swung && swung.answers.length > 0);
    for (const answer of swung.answers) assert.deepEqual(answer.interval, { start: 9.2, end: 9.2 });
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
      compiled, dependency, preparation: [{ ...playback, value: null }, { ...loads, value: null }],
      samples: sample(), sample,
    };
  };
  const work: Record<string, number>[] = [];
  const session = new AutoMovieCompiler({
    observe({ name, type }) {
      if (!name.startsWith("stagingCompilation.")) return;
      const counts = work.at(-1)!;
      const key = name.slice("stagingCompilation.".length) + "." + type;
      counts[key] = (counts[key] ?? 0) + 1;
    },
  });
  const history: ReturnType<typeof capture>[] = [];
  const independent: ReturnType<typeof capture>["dependency"][] = [];
  try {
    for (const height of [0.14, 0.17, 0.14]) {
      work.push({});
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
        if (history.length === 0) {
          independent.push(expected.dependency);
          // An edit skips pose and poseScope reads from the unchanged approaches.
          // Compare its trace with an independent edit from the same starting point.
          assert.ok(fresh.update(atHeight(0.17)).success);
          const edited = fresh.trace(() => fresh.staging.compile(request));
          assert.ok(edited.dependency.complete);
          independent.push(edited.dependency);
        } else if (history.length === 1) {
          assert.notDeepEqual(current.dependency, expected.dependency);
        } else independent.push(expected.dependency);
      } finally {
        fresh.close();
      }
      for (const prior of history) assert.deepEqual(prior.sample(), prior.samples);
      history.push(current);
    }
    assert.notDeepEqual(history[0]!.samples, history[1]!.samples);
    assert.deepEqual(history[0]!.samples, history[2]!.samples);
    const counts = (name: string) => work.map((row) => row[name] ?? 0);
    // One changed approach needs nearby poses on both sides and their rates.
    // The other seven approaches, both rigs and the clock stay the same.
    const [cold, edit, undo] = counts("pose.execute");
    assert.ok(edit! > 0 && edit! <= 9 && edit! < cold!);
    assert.equal(undo, 0);
    assert.ok(counts("pose.reuse")[1]! > 0);
    assert.deepEqual(counts("approach.execute"), [8, 1, 0]);
    assert.deepEqual(counts("times.execute"), [1, 0, 0]);
    assert.deepEqual(counts("canonicalRig.execute"), [2, 0, 0]);
    assert.deepEqual(counts("playedContent.execute"), [1, 1, 0]);
    assert.notDeepEqual(independent[0], independent[1]);
    assert.deepEqual(independent[0], independent[2]);
    assert.deepEqual(history.map(({ dependency }) => dependency), independent);
  } finally {
    session.close();
  }
  for (const prior of history) assert.deepEqual(prior.sample(), prior.samples);
});

/**
 * Three arms that each reach for a place, one after the other. Each has one second for it, and the
 * second arm may turn too slowly for that.
 */
const relayStaging = (speed: number | null): IAutoMovieStaging => {
  const reaches: readonly { readonly id: string; readonly after: string; readonly x: number }[] = [
    { id: "a", after: "begin", x: 0.3 },
    { id: "b", after: "a", x: -0.3 },
    { id: "c", after: "b", x: 0.2 },
  ];
  return {
    ...TRIAL_SETTING,
    id: "relay",
    end: atMoment("end"),
    bodies: reaches.map(({ id }) => {
      const rig: IAutoMovieRig = createReachRig(id, ["y", "y"], 0.3, 30);
      return placeBody(id, id !== "b" || speed === null ? rig : {
        ...rig,
        joints: rig.joints!.map((joint) => joint.motion.type !== "axes" ? joint : {
          ...joint, motion: { ...joint.motion, axes: joint.motion.axes.map((axis) => ({ ...axis, speed })) },
        }),
      }, {}, true);
    }),
    statements: [
      momentAt("begin", 0),
      ...reaches.map(({ id, after }): IAutoMovieStaging["statements"][number] => ({
        type: "instant", id, bounds: [{ after: atMoment(after), least: 1, most: 10 }],
      })),
      momentAt("end", 20),
      ...reaches.map(({ id, x }) => goalOnPlace(`${id} reaches`, atMoment(id), onBody(id, "tip"), { x, y: 0, z: 0.4 })),
    ],
  };
};

test("a step before the one that asks for more time solves its pose once", (): void => {
  const count = (speed: number | null): readonly (number | undefined)[] => {
    const counts: Record<string, number> = {};
    const db = createDatabase({
      observe: ({ type, name }): void => {
        if (type === "execute" || type === "service") counts[name] = (counts[name] ?? 0) + 1;
      },
    });
    const operations = AutoMovieCompilerStagingCompilation.open({
      records: AutoMovieCompilerRecording.create({ registry: db }), rig: () => assert.fail("Every rig is stated in place."),
    });
    try {
      assert.ok(read(db, (context) => operations.motion(context, { staging: relayStaging(speed), demand: { report: false } })).value);
      return ["pose", "times", "base", "approach", "check"].map((name) => counts[`stagingCompilation.${name}`]);
    } finally {
      db.close();
    }
  };
  assert.deepEqual(count(null), [3, 1, 1, 3, 4]);
  // Set the times and lay the base once more, lead the slow arm to its goal at the new second, and look
  // once more at the first arm, whose answers stand.
  assert.deepEqual(count(30), [3, 2, 2, 4, 5]);
});

test.each([4, 8])("AST-UT-06 · Recompute only the edited side of a keyed cut on %d spans (#8562)", (spanCount) => {
  const cutIndex: number = spanCount / 2;
  const makeCutStaging = (incomingAtCut: number, outgoingAtCut: number): IAutoMovieStaging => ({
    ...TRIAL_SETTING,
    id: `keyed-cut-${spanCount}`,
    end: atMoment(`t${spanCount}`),
    bodies: [placeBody("arm", createRowRig("arm", ["bend"]), {}, true)],
    statements: [
      ...Array.from({ length: spanCount + 1 }, (_, i) => momentAt(`t${i}`, i)),
      {
        type: "base",
        id: "stepped",
        body: "arm",
        during: spanOf(atMoment("t0"), atMoment(`t${spanCount}`)),
        pace: { type: "keyed" },
        keys: Array.from({ length: spanCount + 1 }, (_, i) => ({
          at: atMoment(`t${i}`),
          values: [
            {
              of: "bend",
              axis: "turn",
              value: i === cutIndex ? outgoingAtCut : 2 * i,
              rate: 0,
              ...(i === cutIndex ? { incoming: { value: incomingAtCut, rate: 0 } } : {}),
            },
          ],
        })),
      },
    ],
  });

  const sampleMotion = (motion: ReturnType<typeof AutoMovieKinematicsMotionPlaying.prepare>["value"]) => {
    assert.ok(motion !== null);
    const readVal = (second: number, side: "left" | "right"): readonly [number, number] => {
      const b = motion.read({ second, side, rates: true }).bodies[0]!;
      assert.equal(b.type, "present");
      return [b.values[0]!, b.rates![0]!];
    };
    const midpoints = Array.from({ length: spanCount }, (_, s) => readVal(s + 0.5, "left"));
    const cutLeft = readVal(cutIndex, "left");
    const cutRight = readVal(cutIndex, "right");
    return { midpoints, cutLeft, cutRight };
  };

  const baseIncoming: number = 2 * cutIndex - 1;
  const baseOutgoing: number = 2 * cutIndex;
  const checkOracle = (
    sampled: ReturnType<typeof sampleMotion>,
    inc: number,
    out: number,
  ): void => {
    near(sampled.cutLeft[0], inc, 1e-6, "cut left value");
    near(sampled.cutLeft[1], 0, 1e-6, "cut left rate");
    near(sampled.cutRight[0], out, 1e-6, "cut right value");
    near(sampled.cutRight[1], 0, 1e-6, "cut right rate");
    for (let s: number = 0; s < spanCount; ++s) {
      const v0: number = s === cutIndex ? out : 2 * s;
      const v1: number = s + 1 === cutIndex ? inc : 2 * (s + 1);
      // Cubic with zero endpoint rates on [0, 1]: value(0.5) = (v0 + v1)/2, rate(0.5) = 1.5 * (v1 - v0).
      near(sampled.midpoints[s]![0], (v0 + v1) / 2, 1e-6, `span ${s} midpoint value`);
      near(sampled.midpoints[s]![1], 1.5 * (v1 - v0), 1e-6, `span ${s} midpoint rate`);
    }
  };

  // Run both sibling edits (left incoming edit vs right outgoing edit) from the same base.
  for (const [sideName, nextInc, nextOut, changedSpan] of [
    ["incoming", baseIncoming + 0.5, baseOutgoing, cutIndex - 1],
    ["outgoing", baseIncoming, baseOutgoing + 0.5, cutIndex],
  ] as const) {
    const execs: string[] = [];
    const compiler = new AutoMovieCompiler({
      observe({ type, name }) {
        if (type === "execute") execs.push(name);
      },
    });
    let savedPlayer!: NonNullable<ReturnType<typeof AutoMovieKinematicsMotionPlaying.prepare>["value"]>;
    let initialSnapshot!: ReturnType<typeof sampleMotion>;
    try {
      const baseDecl = makeCutStaging(baseIncoming, baseOutgoing);
      assert.ok(compiler.replace([baseDecl]).success);
      const cold = compiler.staging.motion({ staging: baseDecl.id });
      assert.ok(cold.success);
      assert.deepEqual(cold.warnings ?? [], []);
      const prepared = AutoMovieKinematicsMotionPlaying.prepare({ motion: cold.value });
      assert.ok(prepared.success);
      savedPlayer = prepared.value;
      initialSnapshot = sampleMotion(savedPlayer);
      checkOracle(initialSnapshot, baseIncoming, baseOutgoing);

      // Warm repeat performs zero executions.
      execs.length = 0;
      const warm = compiler.staging.motion({ staging: baseDecl.id });
      assert.ok(warm.success);
      assert.deepEqual(warm.value, cold.value);
      assert.equal(execs.length, 0);

      // Edit ONLY one side of the cut: exactly one incident span's coefficients change; all others stay bit-identical.
      const editedDecl = makeCutStaging(nextInc, nextOut);
      assert.ok(compiler.update(editedDecl).success);
      const edited = compiler.staging.motion({ staging: editedDecl.id });
      assert.ok(edited.success);
      const editedPrep = AutoMovieKinematicsMotionPlaying.prepare({ motion: edited.value });
      assert.ok(editedPrep.success);
      const editedSampled = sampleMotion(editedPrep.value);
      checkOracle(editedSampled, nextInc, nextOut);

      // Verify exact single-span coefficient delta in the emitted motion curve.
      const coldCurve = cold.value.curves[0]!;
      const editCurve = edited.value.curves[0]!;
      assert.equal(coldCurve.times.length, spanCount + 1);
      assert.equal(editCurve.times.length, spanCount + 1);
      const changedSpans: number[] = [];
      for (let s: number = 0; s < spanCount; ++s) {
        const off: number = 4 * coldCurve.width * s;
        let differs = false;
        for (let j: number = 0; j < 4 * coldCurve.width; ++j) {
          if (!Object.is(coldCurve.coefficients[off + j], editCurve.coefficients[off + j])) {
            differs = true;
            break;
          }
        }
        if (differs) changedSpans.push(s);
      }
      assert.deepEqual(changedSpans, [changedSpan], `${sideName} edit must change only span ${changedSpan}`);

      // Fresh-session parity on edited declaration.
      using fresh = new AutoMovieCompiler({ capacity: 0 });
      assert.ok(fresh.replace([editedDecl]).success);
      const freshEdited = fresh.staging.motion({ staging: editedDecl.id });
      assert.ok(freshEdited.success);
      assert.deepEqual(edited.value, freshEdited.value);

      // Undo restores exact original motion with zero pose solves and keeps saved player isolated.
      execs.length = 0;
      assert.ok(compiler.update(baseDecl).success);
      const undone = compiler.staging.motion({ staging: baseDecl.id });
      assert.ok(undone.success);
      assert.deepEqual(undone.value, cold.value);
      assert.equal(execs.filter((n) => n === "stagingCompilation.pose").length, 0);
      assert.deepEqual(sampleMotion(savedPlayer), initialSnapshot);
    } finally {
      compiler.close();
    }
    // Saved player stays isolated even after compiler.close().
    assert.deepEqual(sampleMotion(savedPlayer), initialSnapshot);
  }
});

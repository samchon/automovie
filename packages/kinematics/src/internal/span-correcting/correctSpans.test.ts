import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieRigAxis,
  IAutoMovieRigJoint,
  IAutoMovieRigLink,
  IAutoMovieRigSite,
  IAutoMovieStaging,
  IAutoMovieStagingBody,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import { AutoMovieKinematicsStagingPlaying } from "../../services/AutoMovieKinematicsStagingPlaying";
import { standCurve } from "../curve-writing/standCurve";
import { sampleStatement } from "../least-work/sampleStatement";
import type { IMovement } from "../leg-solving/IMovement";
import { checkMovement } from "../leg-solving/checkMovement";
import { playMovement } from "../leg-solving/playMovement";
import { playSteps } from "../leg-solving/playSteps";
import { settleStep } from "../leg-solving/settleStep";
import { layBase } from "../root-carrying/layBase";
import { acceptStaged } from "../test/acceptStaged";
import { bindPasses } from "../test/bindPasses";
import { evaluateStagedCurve } from "../test/evaluateStagedCurve";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { atMoment } from "../test/trial/atMoment";
import { baseOf } from "../test/trial/baseOf";
import { createReachRig } from "../test/trial/createReachRig";
import { goalOnPlace } from "../test/trial/goalOnPlace";
import { momentAt } from "../test/trial/momentAt";
import { offsetFrom } from "../test/trial/offsetFrom";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { timeStaging } from "../test/trial/timeStaging";
import { correctSpans } from "./correctSpans";

test.each(["first missing", "missing", "met", "never measured"] as const)(
  "a refinement keeps the movement and its own evidence when the final reading is %s",
  (last) => {
    const timed = timeStaging({
      ...TRIAL_SETTING, id: "refine", end: atMoment("end"),
      bodies: [placeBody("arm", createReachRig("arm", ["y"], 1, 0), {}, true)],
      statements: [
        momentAt("start", 0), momentAt("end", 1),
        {
          type: "relation", id: "pin", meet: "frames", during: spanOf(atMoment("start"), atMoment("end")),
          a: offsetFrom(TRIAL_WORLD, { x: 0.5, y: 0, z: Math.sqrt(0.75) }), b: onBody("arm", "tip"),
          hold: { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } },
        },
      ],
    });
    const start = acceptStaged(playMovement(timed, {
      ...acceptStaged(layBase(timed)), led: [], corrections: [], masses: [],
    }));
    const pin = timed.staging.statements.findIndex(({ statement }) => statement.id === "pin");
    const interval = { start: 0, end: 1 };
    const reads = [{ body: 0, root: false, coordinates: Int32Array.of(0) }];
    const miss: AutoMovieKinematicsBaseChecking.IMiss = {
      of: { type: "statement", statement: timed.staging.statements[pin]!.address },
      statement: pin, interval, bodies: Int32Array.of(0), worst: 0.5,
      remains: { value: 2 * TRIAL_SETTING.tolerance.distance, unit: "m" },
      weight: 2, cells: { first: 0, weights: Float64Array.of(2) }, reads,
    };
    // Control only the checker's answers. The correction, pose solve,
    // interpolation, scoring and choice of movement run as in playback.
    const trials: { pieces: AutoMovieKinematicsBaseChecking.IProps["pieces"]; checked: AutoMovieKinematicsBaseChecking.IChecked }[] = [];
    const checkBase: typeof timed.passes.checkBase = (_, { pieces }) => {
      const measured = trials.length < (last === "first missing" ? 1 : 2) && last !== "never measured";
      const violations = measured ? [miss] : [];
      const untested = measured || last === "met" ? [] : [{ of: miss.of, interval, missing: "No reading." }];
      const checked: AutoMovieKinematicsBaseChecking.IChecked = {
        violations, untested, answers: { requirements: [{ violations, untested }], supports: [], clearances: [] },
        spans: measured ? [{
          interval, violated: interval, worst: 0.5, violations: Int32Array.of(0),
          seconds: Float64Array.of(0, 1), statements: Int32Array.of(pin), unknowns: reads,
        }] : [],
      };
      trials.push({ pieces, checked });
      return { success: true, value: checked };
    };
    const result = acceptStaged(correctSpans(
      { ...timed, passes: { ...timed.passes, checkBase } }, start, 0, [], { growths: 1, known: [] },
    ));
    assert.equal(trials.length, last === "never measured" ? 1 : last === "first missing" ? 2 : 3);
    const chosen = last === "first missing" ? trials[0]! : last === "missing" ? trials[1]! : trials.at(-1)!;
    assert.equal(result.movement.pieces, chosen.pieces);
    assert.equal(result.look.pieces, chosen.pieces);
    assert.equal(result.look.checked, chosen.checked);
    assert.equal(result.look.checked.untested.length, last === "never measured" ? 1 : 0);
    assert.equal(result.look.checked.violations.length, last === "missing" || last === "first missing" ? 1 : 0);
    if (last === "first missing") {
      assert.equal(result.movement, start);
      assert.deepEqual(result.works, []);
    }
    if (last === "missing") assert.deepEqual(result.works[0]!.between, []);
    if (last === "met") assert.ok(result.works[0]!.between.includes(0.5));
  },
);

test("work across support corrections leaves independent frame answers alone", () => {
  const timed = timeStaging({
    ...TRIAL_SETTING, id: "arms", end: atMoment("end"),
    bodies: ["first", "second"].map((id, index) =>
      placeBody(id, createReachRig(id, ["y", "y"], 0.5, 0), {
        place: { ...TRIAL_ORIGIN, position: { x: 2 * index, y: 0, z: 0 } },
      }, true)),
    statements: [
      momentAt("start", 0), momentAt("middle", 1), momentAt("end", 2),
      goalOnPlace("reach", atMoment("middle"), onBody("first", "tip"), { x: 0.5, y: 0, z: 0.5 }),
      goalOnPlace("stay", atMoment("middle"), onBody("second", "tip"), { x: 2, y: 0, z: 1 }),
    ],
  });
  const history: { props: AutoMovieKinematicsBaseChecking.IProps; checked: AutoMovieKinematicsBaseChecking.IChecked }[] = [];
  const visits: number[] = [];
  const goals = ["reach", "stay"].map((name) => {
    const number = timed.staging.statements.findIndex(({ address }) => address.path.at(-1) === name);
    assert.ok(number >= 0, name);
    return { name, number, key: `${number}//` };
  });
  // Even a look that forgot to ask a goal would have no violations or missing readings.
  const atMiddle = ({ answers }: AutoMovieKinematicsBaseChecking.IChecked, key: string): AutoMovieKinematicsBaseChecking.IAnswer => {
    const found = answers.requirements.filter(({ asked }) =>
      asked?.name === key || asked?.name.startsWith(`${key}#`));
    assert.deepEqual(found.map(({ asked }) => asked?.name), [key]);
    const one = found[0]!;
    assert.deepEqual(one.asked!.interval, { start: 1, end: 1 });
    assert.deepEqual(one.parts, [{ start: 1, end: 1, faults: [], missing: null }]);
    assert.deepEqual([one.violations, one.untested], [[], []]);
    return one;
  };
  const checkBase: typeof timed.passes.checkBase = (unit, props) => {
    const answer = timed.passes.checkBase(unit, props);
    const checked = acceptStaged(answer);
    const cold = acceptStaged(timed.passes.checkBase(unit, { ...props, last: null }));
    assert.deepEqual(checked, cold);
    const old = history.at(-1);
    if (old && old.props.staging === props.staging && old.props.schedule === props.schedule &&
        old.props.reads === props.reads) {
      assert.deepEqual(props.opened, old.props.opened);
      assert.deepEqual(props.loose, old.props.loose);
      assert.deepEqual(props.interval, old.props.interval);
      const warm = acceptStaged(timed.passes.checkBase(unit, {
        ...props, last: { ...old.props, checked: old.checked },
      }));
      assert.deepEqual(warm, cold);
      visits.push(goals.filter(({ key }) => {
        const one = atMiddle(warm, key);
        return one === atMiddle(old.checked, key) && one !== atMiddle(checked, key);
      }).length);
    }
    history.push({ props, checked });
    return answer;
  };
  const played = playSteps({ ...timed, passes: { ...timed.passes, checkBase } }, {
    durations: [], limits: new Map(), wanted: [], counts: new Map(),
  }, null);
  assert.equal(played.type, "played");
  assert.ok(visits.length > 0, `Checks: ${history.length}, steps: ${timed.steps.length}`);
  assert.ok(visits.every((count) => count === 0), JSON.stringify({ visits, steps: timed.steps.length }));
  // The second step can write a new curve even when its goal stays at rest.
  // Check the inputs of both goals independently of the reuse decision.
  const first = history[0]!;
  const second = history[1]!;
  for (const [body, { name, number, key }] of goals.entries()) {
    const previous = atMiddle(first.checked, key);
    const next = atMiddle(second.checked, key);
    const index = first.checked.answers.requirements.indexOf(previous);
    assert.ok(index >= 0, name);
    assert.equal(second.checked.answers.requirements[index], next);
    assert.deepEqual(atMiddle(played.checked, key), next);
    for (const { props } of [first, second]) {
      const sample = sampleStatement(props, { number, wanted: null, bounds: new Map(), rolled: null }, 1, "left");
      if (typeof sample === "string") assert.fail(sample);
      assert.deepEqual(sample.rows.map(({ part }) => part), ["x", "y", "z"]);
      const target = body === 0 ? [0.5, 0, 0.5] : [2, 0, 1];
      const error = AutoMovieGeometryMath.hypot(
        sample.rows[0]!.value - target[0]!,
        sample.rows[1]!.value - target[1]!,
        sample.rows[2]!.value - target[2]!,
      );
      assert.ok(error <= TRIAL_SETTING.tolerance.distance, `${name} missed by ${error} m`);
      assert.ok(sample.weight <= 1, name);
    }
    const before = first.props.pieces.filter((one) => one.body === body);
    const after = second.props.pieces.filter((one) => one.body === body);
    if (body === 0) {
      assert.deepEqual(before, after);
      assert.equal(next, previous);
    } else {
      assert.notDeepEqual(before, after);
      assert.notEqual(next, previous);
    }
  }
});

test("a carriage that sets off inside a corrected time is met at that second and leaves nothing to tell", () => {
  /** Drive an arm whose tip stays in the world, and count its solves with or without the bends of its way. */
  const drive = (
    keys: readonly (readonly [string, number])[],
    isBent: boolean,
    joints: readonly (readonly [string, number, number])[] = [],
  ) => {
    const during = spanOf(atMoment("start"), atMoment("end"));
    const timed = timeStaging({
      ...TRIAL_SETTING, id: "carriage", end: atMoment("end"), tolerance: { ...TRIAL_SETTING.tolerance, distance: 0.0005 },
      // Both links of 0.5 m reach a tip 0.7 m ahead with a bend of 45.573 degrees to each side. The arm
      // rests with its second hinge bent to the same side, so only one of both ways to the tip is near.
      bodies: [placeBody("carriage", createReachRig("carriage", ["y", "y"], 0.5, 45), {
        place: TRIAL_ORIGIN,
        values: [{ of: "h0", axis: "turn", value: -45.573 }, { of: "h1", axis: "turn", value: 91.146 }],
      })],
      statements: [
        momentAt("start", 0), momentAt("off", 1.25), momentAt("end", 2),
        baseOf(
          "drives",
          "carriage",
          during,
          joints.map(([at, h0, h1]) => ({
            at: atMoment(at),
            values: [{ of: "h0", axis: "turn", value: h0 }, { of: "h1", axis: "turn", value: h1 }],
          })),
          {
            root: { in: TRIAL_WORLD, keys: keys.map(([at, x]) => ({ at: atMoment(at), place: { ...TRIAL_ORIGIN, position: { x, y: 0, z: 0 } } })) },
          },
        ),
        {
          type: "goal", id: "stays", when: during,
          aim: {
            type: "frame", in: offsetFrom(TRIAL_WORLD, { x: 0, y: 0, z: 0.7 }), frame: onBody("carriage", "tip"),
            hold: { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } },
          },
        },
      ],
    });
    const solved: number[] = [];
    const bends: Set<number> = new Set();
    const played = playSteps({
      ...timed, passes: {
        ...timed.passes,
        solvePose: (unit, asked) => {
          solved.push(asked.second);
          return timed.passes.solvePose(unit, asked);
        },
        checkBase: (unit, props) => {
          const looked = timed.passes.checkBase(unit, props);
          if (!looked.success) return looked;
          return {
            ...looked, value: {
              ...looked.value, spans: looked.value.spans.map(({ bends: own, ...span }) => {
                own?.forEach(({ second }) => bends.add(second));
                return isBent && own !== undefined ? { ...span, bends: own } : span;
              }),
            },
          };
        },
      },
    }, { durations: [], limits: new Map(), wanted: [], counts: new Map() }, null);
    assert.ok(played.type === "played");
    return { bends: [...bends], solved, pieces: played.movement.pieces, missed: played.checked.violations.map(({ of, interval, worst, remains }) => [of, interval, worst, remains.value]) };
  };
  const late = [["start", 0], ["off", 0], ["end", 0.3]] as const;
  const bent = drive(late, true);
  const plain = drive(late, false);
  const detail: string = JSON.stringify([bent, plain].map(({ bends, solved, missed, pieces }) => ({
    bends, solves: solved.length, missed, knots: pieces.map(({ coordinates }) => coordinates.map((one) => one && [...one.times].map((second) => [second, evaluateStagedCurve(one, second)[0]]))),
  })));
  assert.ok(bent.bends.includes(1.25), detail);
  assert.deepEqual(bent.missed, [], detail);
  assert.ok(plain.missed.length > 0, detail);
  // Only the time with the bend is divided once more.
  assert.ok(bent.solved.length <= plain.solved.length + 1, detail);
  // An eased approach between two keys still has jerk bends that save solves and pieces.
  const smooth = [["start", 0], ["end", 0.3]] as const;
  const easedBent = drive(smooth, true);
  const easedPlain = drive(smooth, false);
  assert.deepEqual(easedBent.missed, []);
  assert.deepEqual(easedPlain.missed, []);
  assert.ok(easedBent.solved.length < easedPlain.solved.length);
  // One cubic from the first to the last second for both root and joints has no bend, and nothing changes there.
  const endH1: number = 2 * AutoMovieGeometryMath.degrees(AutoMovieGeometryMath.acos(AutoMovieGeometryMath.hypot(0.3, 0.7)));
  const endH0: number = AutoMovieGeometryMath.degrees(AutoMovieGeometryMath.atan2(-0.3, 0.7)) - endH1 / 2;
  const keyed = [["start", -45.573, 91.146], ["end", endH0, endH1]] as const;
  assert.deepEqual(drive(smooth, true, keyed), drive(smooth, false, keyed));
});

test("a step finds behind a look at another clock, load, partition or detached link what a first look finds", () => {
  const stage = (middle: number) => timeStaging({
    ...TRIAL_SETTING, id: "arm", end: atMoment("end"),
    bodies: [placeBody("arm", createReachRig("arm", ["y", "y"], 0.5, 0), { place: TRIAL_ORIGIN }, true)],
    statements: [
      momentAt("start", 0), momentAt("middle", middle), momentAt("end", 2),
      goalOnPlace("stay", atMoment("middle"), onBody("arm", "tip"), { x: 0, y: 0, z: 1 }),
    ],
  });
  const timed = stage(1);
  const checks: AutoMovieKinematicsBaseChecking.IProps[] = [];
  const checkBase: typeof timed.passes.checkBase = (unit, props) => {
    checks.push(props);
    const answer = timed.passes.checkBase(unit, props);
    assert.deepEqual(answer, timed.passes.checkBase(unit, { ...props, last: null }));
    return answer;
  };
  const observed = { ...timed, passes: { ...timed.passes, checkBase } };
  const base: IMovement = { ...acceptStaged(layBase(timed)), led: [], corrections: [], masses: [] };
  const interval = { start: 0, end: 2 };
  const loaded: IMovement = {
    ...base, outside: {
      ...base.outside, bodies: [0], influences: {
        pushes: [],
        forces: [{ body: 0, statement: 0, force: standCurve("place", [0, 1, 0], interval), moment: null }],
      },
    },
  };
  const parted: IMovement = {
    ...base, pieces: base.pieces.map((one) => ({
      ...one, parted: [{
        link: 2, place: standCurve("place", [0, 0, 0.5], interval),
        attitude: standCurve("attitude", [0, 0, 0, 1], interval),
      }],
    })),
  };
  const split: IMovement = {
    ...base, pieces: base.pieces.flatMap((one) => [
      { ...one, interval: { start: 0, end: 1 } },
      { ...one, interval: { start: 1, end: 2 } },
    ]),
  };
  // The check above compares each answer behind the other look with that of a first one.
  for (const [before, after, old] of [
    [base, base, observed],
    [base, base, { ...observed, schedule: stage(1.5).schedule }],
    [base, loaded, observed], [loaded, base, observed],
    [base, parted, observed], [parted, base, observed],
    [base, split, observed], [split, base, observed],
  ] as const) {
    const look = acceptStaged(checkMovement(old, before, 0, null));
    checks.length = 0;
    const answer = acceptStaged(settleStep(observed, after, after, 0, [],
      () => ({ next: null, rounds: [] }), { timed: old, look }));
    assert.equal(answer.type, "settled");
    assert.ok(checks.length > 0);
    assert.equal(checks[0]!.last, look);
  }
});

test("glance and competing-target attention respect acceleration limits at transition and split knots", () => {
  const zero = { x: 0, y: 0, z: 0 };
  const level = { x: 0, y: 0, z: 0, w: 1 };
  const axis = (id: string, direction: { x: number; y: number; z: number }, least: number, most: number) => ({
    id, motion: "turn" as const, direction, range: { least, most }, rest: 0, speed: 1080, acceleration: 10800,
  });
  const looks = (id: string, parent: string, position: { x: number; y: number; z: number }, twist: number, flexion: number) => ({
    id, parent, child: id, frame: { position, rotation: level },
    motion: { type: "axes" as const, axes: [axis("twist", { x: 0, y: 1, z: 0 }, -twist, twist), axis("flexion", { x: 1, y: 0, z: 0 }, -flexion, flexion)] },
  });
  const link = (id: string) => ({ id, mass: { mass: 0, centre: zero, moments: zero, products: zero }, solids: [] });
  const rig = {
    type: "rig" as const, id: "head",
    links: [link("trunk"), link("waist"), link("chest"), link("neck"), link("head"), link("leftEye"), link("rightEye")],
    joints: [
      { id: "waist", parent: "trunk", child: "waist", frame: { position: { x: 0, y: 0.05, z: 0 }, rotation: level }, motion: { type: "axes" as const, axes: [axis("flexion", { x: 1, y: 0, z: 0 }, -20, 45)] } },
      looks("chest", "waist", { x: 0, y: 0.25, z: 0 }, 45, 30),
      looks("neck", "chest", { x: 0, y: 0.28, z: 0 }, 40, 30),
      looks("head", "neck", { x: 0, y: 0.1, z: 0 }, 40, 30),
      looks("leftEye", "head", { x: 0.03, y: 0.06, z: 0.08 }, 40, 30),
      looks("rightEye", "head", { x: -0.03, y: 0.06, z: 0.08 }, 40, 30),
    ],
  };
  const toward = { type: "offset" as const, from: TRIAL_WORLD, by: { position: { x: 1.5, y: 1.5, z: 1 }, rotation: level } };
  const towardLow = { type: "offset" as const, from: TRIAL_WORLD, by: { position: { x: -1.5, y: 1.5, z: 1 }, rotation: level } };
  const ahead = { x: 0, y: 0, z: 1 };
  const lookAt = (
    id: string,
    part: string,
    within: number,
    joints: readonly string[],
    when: ReturnType<typeof spanOf> | { readonly type: "moment"; readonly at: ReturnType<typeof atMoment> },
    target: typeof toward,
    rank?: number,
    peak?: number,
  ) => ({
    type: "goal" as const,
    id,
    when,
    ...(rank === undefined ? {} : { rank }),
    by: joints.flatMap((of) => [{ body: "a", of, axis: "twist" }, { body: "a", of, axis: "flexion" }]),
    approach: {
      from: atMoment("begin"),
      ...(peak === undefined ? {} : { pace: { type: "eased" as const, peak } }),
    },
    aim: {
      type: "measure" as const, within: { least: 0, most: within },
      measure: {
        type: "angle" as const, a: onBody("a", part), axisA: ahead,
        b: { type: "aimed" as const, from: onBody("a", part), axis: ahead, toward: target }, axisB: ahead,
      },
    },
  });

  // Case 1: glance (interval eye goals meeting head arrival at 0.2 -> 0.4 s).
  const glanceTimed = timeStaging({
    ...TRIAL_SETTING, id: "glance-accel", end: atMoment("close"),
    tolerance: { distance: 0.001, angle: 0.5, time: 0.001 },
    bodies: [placeBody("a", rig, { place: { position: { x: 0, y: 0.895, z: 0 }, rotation: level } }, true)],
    statements: [
      momentAt("begin", 0), momentAt("arrival", 0.2), momentAt("turned", 0.4), momentAt("close", 1),
      lookAt("leftEye", "leftEye", 1, ["leftEye"], spanOf(atMoment("arrival"), atMoment("turned")), toward),
      lookAt("rightEye", "rightEye", 1, ["rightEye"], spanOf(atMoment("arrival"), atMoment("turned")), toward),
      lookAt("head", "head", 15, ["neck", "head"], { type: "moment", at: atMoment("turned") }, toward),
    ],
  });
  const glance = playSteps(glanceTimed, { durations: [], limits: new Map(), wanted: [], counts: new Map() }, null);
  assert.equal(glance.type, "played");
  assert.deepEqual(glance.checked.violations, []);
  assert.deepEqual(glance.rounds, []);

  // Case 2: stronger of two targets with lagging chest carrier.
  const attendTimed = timeStaging({
    ...TRIAL_SETTING, id: "attend-accel", end: atMoment("close"),
    tolerance: { distance: 0.001, angle: 0.5, time: 0.001 },
    bodies: [placeBody("a", rig, { place: { position: { x: 0, y: 0.895, z: 0 }, rotation: level } }, true)],
    statements: [
      momentAt("begin", 0), momentAt("arrival", 0.25), momentAt("turned", 0.5), momentAt("end", 1), momentAt("close", 1.6),
      lookAt("lowLeftEye", "leftEye", 1, ["leftEye"], spanOf(atMoment("arrival"), atMoment("end")), towardLow, 1200),
      lookAt("lowRightEye", "rightEye", 1, ["rightEye"], spanOf(atMoment("arrival"), atMoment("end")), towardLow, 1200),
      lookAt("lowHead", "head", 15, ["neck", "head"], spanOf(atMoment("turned"), atMoment("end")), towardLow, 1200),
      lookAt("leftEye", "leftEye", 1, ["leftEye"], spanOf(atMoment("arrival"), atMoment("end")), toward, 900, 0.4),
      lookAt("rightEye", "rightEye", 1, ["rightEye"], spanOf(atMoment("arrival"), atMoment("end")), toward, 900, 0.4),
      lookAt("head", "head", 15, ["neck", "head"], spanOf(atMoment("turned"), atMoment("end")), toward, 900, 0.4),
      ...(["twist", "flexion"] as const).map((ax) => ({
        type: "addition" as const, id: `carrier_${ax}`,
        during: spanOf(atMoment("begin"), atMoment("end")), ramp: 0.05,
        law: { type: "lag" as const, of: { body: "a", of: "head", axis: ax }, delay: 0.1 },
        on: [{ type: "coordinate" as const, coordinate: { body: "a", of: "chest", axis: ax }, factor: 0.4 }],
      })),
    ],
  });
  const attend = playSteps(attendTimed, { durations: [], limits: new Map(), wanted: [], counts: new Map() }, null);
  assert.equal(attend.type, "played");
  const limitMisses = attend.checked.violations.filter(({ of }) => of.type === "limit");
  assert.deepEqual(limitMisses, []);
  assert.deepEqual(attend.rounds, []);
  const coordIndex = (of: string, ax: string): number =>
    attendTimed.staging.bodies[0]!.rig.coordinates.findIndex((c) => c.of === of && c.axis === ax);
  const valueAt = (of: string, ax: string, second: number): number => {
    const curve = attend.movement.pieces[0]!.coordinates[coordIndex(of, ax)];
    return curve ? evaluateStagedCurve(curve, second)[0]! : 0;
  };
  assert.ok(valueAt("head", "twist", 0.5) + valueAt("neck", "twist", 0.5) > 20);
  assert.ok(Math.max(...[0.2, 0.3, 0.4, 0.5].map((t) => Math.abs(valueAt("chest", "twist", t)))) > 0.5);
});

test("pick up with closing finger and world carry keeps continuous velocities at carry arrival", () => {
  const level = { x: 0, y: 0, z: 0, w: 1 };
  const rot = (axis: "x" | "y" | "z", deg: number) => {
    const half = AutoMovieGeometryMath.radians(deg) / 2;
    const s = Math.sin(half);
    return {
      x: axis === "x" ? s : 0,
      y: axis === "y" ? s : 0,
      z: axis === "z" ? s : 0,
      w: Math.cos(half),
    };
  };
  const reacher = (
    id: string,
    length: number,
    at: IAutoMovieVector3,
    facing = 0,
    values: Readonly<Partial<Record<"turn" | "lift" | "bend", number>>> = {},
  ): IAutoMovieStagingBody => {
    const axis = (name: string, direction: IAutoMovieVector3, least: number, most: number, rest: number): IAutoMovieRigAxis =>
      ({ id: name, motion: "turn", direction, range: { least, most }, rest, speed: 720, acceleration: 7200 });
    const joint = (name: string, parent: string, child: string, position: IAutoMovieVector3, own: IAutoMovieRigAxis): IAutoMovieRigJoint =>
      ({ id: name, parent, child, frame: { position, rotation: level }, motion: { type: "axes", axes: [own] } });
    const across = (length * length) / 6;
    const bar = (name: string): IAutoMovieRigLink => ({
      id: name,
      mass: { mass: 2, centre: { x: 0, y: 0, z: length / 2 }, moments: { x: across, y: across, z: 0.0004 }, products: { x: 0, y: 0, z: 0 } },
      solids: [{
        kind: "capsule", id: `${name}Hull`, material: "steel", radius: 0.02, halfLength: length / 2 - 0.02,
        transform: { position: { x: 0, y: 0, z: length / 2 }, rotation: rot("x", 90) },
      }],
    });
    return {
      id, fixed: true,
      start: {
        in: { type: "world" }, place: { position: at, rotation: rot("y", facing) },
        values: [{ of: "turn", value: values.turn ?? 0 }, { of: "lift", value: values.lift ?? 40 }, { of: "bend", value: values.bend ?? -80 }],
      },
      rig: {
        type: "rig", id,
        materials: [{ id: "steel", friction: 0.5, restitution: 0, compliance: 0, damping: 0 }],
        links: [
          {
            id: "post", mass: null,
            solids: [{
              kind: "box", id: "postHull", material: "steel", halfExtents: { x: 0.05, y: 0.3, z: 0.05 },
              transform: { position: { x: 0, y: 0.3, z: 0 }, rotation: level },
            }],
          },
          { id: "hub", mass: { mass: 0, centre: { x: 0, y: 0, z: 0 }, moments: { x: 0, y: 0, z: 0 }, products: { x: 0, y: 0, z: 0 } }, solids: [] },
          bar("near"), bar("far"),
        ],
        joints: [
          joint("turn", "post", "hub", { x: 0, y: 0.6, z: 0 }, axis("about", { x: 0, y: 1, z: 0 }, -170, 170, 0)),
          joint("lift", "hub", "near", { x: 0, y: 0, z: 0 }, axis("about", { x: -1, y: 0, z: 0 }, -60, 100, 40)),
          joint("bend", "near", "far", { x: 0, y: 0, z: length }, axis("about", { x: -1, y: 0, z: 0 }, -160, -5, -80)),
        ],
        sites: [{
          id: "tip", material: "steel", surface: { type: "point" },
          on: { type: "link", id: "far", frame: { position: { x: 0, y: 0, z: length }, rotation: rot("x", 90) } },
        }],
      },
    };
  };
  const box = (id: string, half: IAutoMovieVector3, mass: number | null, at: IAutoMovieVector3): IAutoMovieStagingBody => {
    const { x, y, z } = half;
    const share = (mass ?? 0) / 3;
    const face = (site: string, height: number): IAutoMovieRigSite => ({
      id: site, material: "wood",
      on: { type: "link", id: "box", frame: { position: { x: 0, y: height, z: 0 }, rotation: height < 0 ? rot("z", 180) : level } },
      surface: { type: "patch", outline: [{ x: -x, z: -z }, { x, z: -z }, { x, z }, { x: -x, z }] },
    });
    return {
      id, ...(mass === null ? { fixed: true } : {}),
      start: { in: { type: "world" }, place: { position: at, rotation: level } },
      rig: {
        type: "rig", id,
        materials: [{ id: "wood", friction: 0.6, restitution: 0, compliance: 0, damping: 0 }],
        links: [{
          id: "box",
          mass: mass === null ? null : {
            mass, centre: { x: 0, y: 0, z: 0 }, products: { x: 0, y: 0, z: 0 },
            moments: { x: share * (y * y + z * z), y: share * (z * z + x * x), z: share * (x * x + y * y) },
          },
          solids: [{ kind: "box", id: "hull", material: "wood", halfExtents: half, transform: { position: { x: 0, y: 0, z: 0 }, rotation: level } }],
        }],
        sites: [
          face("top", y), face("bottom", -y),
          { id: "middle", material: "wood", on: { type: "link", id: "box", frame: { position: { x: 0, y: 0, z: 0 }, rotation: level } }, surface: { type: "point" } },
        ],
      },
    };
  };
  const OPEN = { turnX: { type: "open" as const }, turnY: { type: "open" as const }, turnZ: { type: "open" as const } };
  const makeStaging = (closing: boolean): IAutoMovieStaging => ({
    ...TRIAL_SETTING,
    id: "collab-pickup",
    gravity: { x: 0, y: -9.81, z: 0 },
    end: atMoment("close"),
    tolerance: { distance: 0.001, angle: 0.5, time: 0.001 },
    bodies: [
      reacher("one", 0.5, { x: 0, y: 0, z: 0 }),
      box("source", { x: 0.25, y: 0.3, z: 0.08 }, null, { x: 0, y: 0.3, z: 0.42 }),
      box("bucket", { x: 0.04, y: 0.04, z: 0.04 }, 0.3, { x: 0, y: 0.64, z: 0.42 }),
      reacher("finger", 0.4, { x: 0.6, y: 0.04, z: 0.42 }, -90, { lift: 40, bend: -50 }),
    ],
    statements: [
      momentAt("begin", 0),
      momentAt("close", 1.5),
      { type: "instant", id: "contact", bounds: [{ after: atMoment("begin"), least: 0, prefers: 0.6 }] },
      { type: "instant", id: "lifts", bounds: [{ after: atMoment("contact"), least: 0.15, most: 0.15 }] },
      { type: "instant", id: "arrival", bounds: [{ after: atMoment("lifts"), least: 0, prefers: 0.4 }] },
      {
        type: "relation", id: "given", during: spanOf(atMoment("begin"), atMoment("lifts")), meet: "frames",
        a: offsetFrom(onBody("source", "top"), { x: 0, y: 0, z: 0 }, level),
        b: offsetFrom(onBody("bucket", "bottom"), { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 1, w: 0 }),
        end: { over: 0, clear: 0.03 },
      },
      {
        type: "relation", id: "taken", during: spanOf(atMoment("contact"), null), meet: "frames",
        a: onBody("one", "tip"), b: onBody("bucket", "top"), hold: OPEN,
        begin: { over: 0, approach: { from: atMoment("begin") } },
      },
      ...(closing
        ? [
            {
              type: "meeting" as const, id: "solid", during: spanOf(atMoment("begin"), null),
              a: { bodies: ["finger"], only: [{ body: "finger", part: "far" }] },
              b: { bodies: ["bucket"] },
              law: { type: "solid" as const, depth: 0, moves: "a" as const },
            },
            {
              type: "goal" as const, id: "enters0", when: { type: "moment" as const, at: atMoment("begin") },
              by: [{ body: "finger", of: "bend" }], roots: [] as const, approach: { from: atMoment("begin") },
              aim: {
                type: "measure" as const,
                measure: { type: "clearance" as const, a: { bodies: ["finger"], only: [{ body: "finger", part: "far" }] }, b: { bodies: ["bucket"] } },
                within: { least: 0 },
              },
            },
            {
              type: "goal" as const, id: "opens0", when: { type: "moment" as const, at: atMoment("contact") },
              approach: { from: atMoment("begin") },
              aim: { type: "measure" as const, measure: { type: "coordinate" as const, coordinate: { body: "finger", of: "bend" } }, within: { least: -50, most: -50 } },
            },
            {
              type: "goal" as const, id: "closes0", when: spanOf(atMoment("lifts"), null),
              by: [{ body: "finger", of: "bend" }], roots: [] as const, approach: { from: atMoment("contact") },
              aim: {
                type: "measure" as const,
                measure: { type: "clearance" as const, a: { bodies: ["finger"], only: [{ body: "finger", part: "far" }] }, b: { bodies: ["bucket"] } },
                within: { most: 0 }, tolerance: 0.5,
              },
            },
          ]
        : []),
      {
        type: "goal", id: "arrives", when: spanOf(atMoment("arrival"), null),
        approach: { from: atMoment("lifts") },
        aim: {
          type: "frame",
          in: offsetFrom(TRIAL_WORLD, { x: 0, y: 0.85, z: 0.5 }, level),
          frame: onBody("bucket", "middle"),
          hold: OPEN,
        },
      },
    ],
  });
  const passes = bindPasses();
  const run = (closing: boolean, before: AutoMovieKinematicsStagingPlaying.IPlayed | null) => {
    const played = AutoMovieKinematicsStagingPlaying.play({
      passes,
      staging: makeStaging(closing),
      before,
      continues: null,
      rig: () => assert.fail("inline rigs only"),
    });
    assert.ok(played.value !== null);
    const reported = AutoMovieKinematicsStagingPlaying.report(passes, played.value);
    return {
      played: played.value,
      limits: reported.report.limits.filter(({ answer }) => answer.outcome.type !== "met"),
      findings: reported.findings.map(({ reason }) => reason),
    };
  };
  const carryOnly = run(false, null);
  const freshBoth = run(true, null);
  const editBoth = run(true, carryOnly.played);
  assert.deepEqual(
    { carryOnly: carryOnly.limits, freshBoth: freshBoth.limits, editBoth: editBoth.limits },
    { carryOnly: [], freshBoth: [], editBoth: [] },
    JSON.stringify({
      carryOnly: { limits: carryOnly.limits, findings: carryOnly.findings },
      freshBoth: { limits: freshBoth.limits, findings: freshBoth.findings },
      editBoth: { limits: editBoth.limits, findings: editBoth.findings },
    }),
  );
  assert.deepEqual(freshBoth.findings, []);
  assert.deepEqual(editBoth.findings, []);
  assert.deepEqual(editBoth.played.motion, freshBoth.played.motion);
});

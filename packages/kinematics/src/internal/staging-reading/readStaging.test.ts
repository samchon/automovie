import { AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";
import type {
  IAutoMovieInstantReference,
  IAutoMovieResolvedRig,
  IAutoMovieResolvedStaging,
  IAutoMovieRig,
  IAutoMovieStaging,
  IAutoMovieStagingPredicate,
  IAutoMovieStagingResult,
  IAutoMovieStagingStatement,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieKinematicsRigAdmission } from "../../services/AutoMovieKinematicsRigAdmission";
import { AutoMovieKinematicsStagingReading } from "../../services/AutoMovieKinematicsStagingReading";
import { EXCAVATOR_DIGS_STAGING } from "../test/EXCAVATOR_DIGS_STAGING";
import { PERSON_LIFTS_STAGING } from "../test/PERSON_LIFTS_STAGING";
import { acceptStaged } from "../test/acceptStaged";
import { listWrongValues } from "../test/listWrongValues";
import { stageSixLegged } from "../test/stageSixLegged";
import { valueAt } from "../test/valueAt";
import { mendText } from "./mendText";
import { readMended } from "./readMended";
import { readStaging } from "./readStaging";

const at = (id: string, offset?: number): IAutoMovieInstantReference => ({ type: "instant", id, ...(offset === undefined ? {} : { offset }) });
const START: IAutoMovieStagingStatement = { type: "instant", id: "start", at: { type: "second", second: 0 } };
const stands: IAutoMovieStagingPredicate = {
  type: "within", measure: { type: "distance", from: { type: "world" }, to: { type: "body", body: "walker", frame: "hub" } }, within: { most: 9 },
};
const asks = (id: string, moment: IAutoMovieInstantReference): IAutoMovieStagingStatement => ({ type: "condition", id, when: { type: "moment", at: moment }, that: stands });

type Answer = IAutoMovieStagingResult<IAutoMovieResolvedStaging, IAutoMovieResolvedStaging | null>;

/** Read a staging with the rigs of the sound one that it was made from. */
function read(staging: IAutoMovieStaging, sound: IAutoMovieStaging = staging): Answer {
  const rigs: readonly IAutoMovieResolvedRig[] = sound.bodies.map(({ rig }) => acceptStaged(AutoMovieKinematicsRigAdmission.admit({ rig: rig as IAutoMovieRig })));
  return readStaging({ staging, rigs: Object.fromEntries(staging.bodies.map(({ id }, index) => [id, rigs[index]!])) });
}

/** The errors of an answer, and the value that it gives all the same. */
function mended(staging: IAutoMovieStaging): { readonly errors: Extract<Answer, { readonly success: false }>["errors"]; readonly value: IAutoMovieResolvedStaging } {
  const answer: Answer = read(staging);
  assert.ok(answer.success === false && answer.value !== null);
  return { errors: answer.errors, value: answer.value };
}

const idsOf = ({ statements }: IAutoMovieResolvedStaging): readonly string[] => statements.map(({ address }) => address.path.join("/"));

test("a long repair chain distinguishes signed zeros even when every serialized row is identical", () => {
  const rows = Array.from({ length: 24 }, () => -0);
  let reads = 0;
  const result = readMended({ rows }, {
    read(text) {
      ++reads;
      const report = AutoMovieGeometryRigReadingOperations.openReport("rows");
      const index = text.rows.findIndex((value) => Object.is(value, -0));
      if (index >= 0)
        AutoMovieGeometryRigReadingOperations.checkNumber(report, ["rows", index], -1, { least: 0 });
      return { report, value: text.rows };
    },
    propose: (_, finding) => [{ at: finding.segments, to: 0 }],
    order: ["rows"], isLeft: () => true,
  });
  assert.equal(reads, 25);
  assert.deepEqual(result.value, Array(24).fill(0));
  assert.deepEqual(result.errors.map(({ segments }) => segments), rows.map((_, i) => ["rows", i]));
  assert.deepEqual(result.leftOut, []);
  assert.ok(rows.every((value) => Object.is(value, -0)));
});

test("a missing child in a mixed repair does not shift later findings or become an omission", () => {
  const declared = { rows: [-1, -2, 3] };
  const repair = () => readMended(declared, {
    read(text) {
      const report = AutoMovieGeometryRigReadingOperations.openReport("rows");
      if (text.rows[0]! < 0)
        AutoMovieGeometryRigReadingOperations.checkNumber(report, ["rows", 0], text.rows[0]!, { least: 0 });
      if (text.rows.length === 3)
        AutoMovieGeometryRigReadingOperations.checkNumber(report, ["absent"], -3, { least: 0 });
      return { report, value: text.rows };
    },
    propose: (_, finding) => [{ at: finding.segments }],
    order: ["rows"], isLeft: () => true,
  });
  const result = repair();
  assert.deepEqual(result.value, [3]);
  assert.deepEqual(result.leftOut, [["rows", 0], ["rows", 1]]);
  assert.deepEqual(result.errors.map(({ segments }) => segments), [["rows", 0], ["rows", 1], ["absent"]]);
  assert.deepEqual(result.warnings, []);
  assert.deepEqual(repair(), result);
  assert.deepEqual(declared, { rows: [-1, -2, 3] });
});

test("remedies distinguish signed zero, missing and own undefined without changing prototypes", () => {
  const before = { rows: [0], value: -0 };
  const after = mendText(before, [
    { at: ["rows", 0], to: -0 }, { at: ["value"], to: 0 },
    { at: ["missing"], to: undefined }, { at: ["__proto__"], to: { own: true } },
  ]);
  assert.deepEqual(after.rows, [-0]);
  assert.equal(after.value, 0);
  assert.equal(Object.hasOwn(after, "missing"), true);
  assert.deepEqual(Object.getOwnPropertyDescriptor(after, "__proto__")?.value, { own: true });
  assert.equal(Object.getPrototypeOf(after), Object.prototype);
  assert.equal(mendText(after, [{ at: ["missing"], to: undefined }]), after);
  assert.deepEqual(mendText(after, [
    { at: ["rows", 0], to: 0 }, { at: ["value"], to: -0 }, { at: ["missing"] }, { at: ["__proto__"] },
  ]), before);
  assert.deepEqual(before, { rows: [0], value: -0 });
});

describe("Reading without what cannot be read", (): void => {
  test("a statement that names nothing known is left out, and the others are read", (): void => {
    const staging: IAutoMovieStaging = stageSixLegged([START, asks("lost", at("nowhere")), asks("kept", at("start"))]);
    const { errors, value } = mended(staging);
    assert.deepEqual(errors.map(({ kind, segments }) => [kind, segments]), [["reference", ["statements", 1, "when", "at", "id"]]]);
    assert.match(errors[0]?.reason ?? "", /"lost" is left out/);
    assert.deepEqual(idsOf(value), ["start", "kept"]);
    assert.deepEqual(value.leftOut, [["statements", 1]]);
    assert.deepEqual(value.staging, { ...staging, statements: [staging.statements[0], staging.statements[2]] });
    // The rest is what it is without the lost one.
    const { leftOut, ...rest } = value;
    assert.deepEqual(rest, acceptStaged(read(value.staging)));
  });

  test.each([
    ["the only attitude of a way", {
      type: "path", id: "lost", during: { type: "interval", from: at("start"), to: at("start", 1) }, pace: { type: "eased" },
      course: {
        type: "points", frame: { type: "body", body: "walker" }, in: { type: "world" }, points: [{ place: { x: 0, y: 0.4, z: 1 } }],
        attitude: { type: "keyed", keys: [{ at: at("nowhere"), rotation: { x: 0, y: 0, z: 0, w: 1 } }] },
      },
    }],
    ["the only key", { type: "keys", id: "lost", body: "walker", pace: { type: "keyed" }, keys: [{ at: at("nowhere"), values: [{ of: "upper-0", axis: "turn", value: 5 }] }] }],
    ["the only value of the only key", { type: "keys", id: "lost", body: "walker", pace: { type: "keyed" }, keys: [{ at: at("start"), values: [{ of: "nothing", value: 5 }] }] }],
    ["the only value of a base", {
      type: "base", id: "lost", body: "walker", pace: { type: "keyed" }, during: { type: "interval", from: at("start"), to: at("start", 1) },
      keys: [{ at: at("start"), values: [{ of: "nothing", value: 5 }] }],
    }],
  ] satisfies readonly (readonly [string, IAutoMovieStagingStatement])[])("a statement that loses %s is left out with both told, and the others are read", (_, lost): void => {
    const { errors, value } = mended(stageSixLegged([START, lost, asks("kept", at("start"))]));
    assert.deepEqual(errors.map(({ kind, segments }) => [kind, segments[1]]).sort(), [["missing", 1], ["reference", 1]]);
    assert.deepEqual(idsOf(value), ["start", "kept"]);
  });

  test("what hangs on a lost statement names it as the cause, at its place in the declaration", (): void => {
    const after = (id: string, of: string): IAutoMovieStagingStatement => asks(id, { type: "edge", statement: of, side: "begin" });
    const { errors, value } = mended(stageSixLegged([START, asks("first", at("nowhere")), after("second", "first"), after("third", "second"), asks("kept", at("start"))]));
    assert.deepEqual(errors.map(({ segments }) => segments[1]), [1, 2, 3]);
    assert.deepEqual(errors.map(({ causes = [] }) => causes.map(({ segments }) => segments[1])), [[], [1], [2]]);
    assert.deepEqual(idsOf(value), ["start", "kept"]);
    assert.deepEqual(value.leftOut, [["statements", 1], ["statements", 2], ["statements", 3]]);
    const place = (segments: AutoMovieGeometryRigReadingOperations.ReadingPath): AutoMovieGeometryRigReadingOperations.ReadingPath => AutoMovieKinematicsStagingReading.locate({ staging: value, segments });
    assert.deepEqual(place(["statements", 0]), ["statements", 0]);
    assert.deepEqual(place(["statements", 1, "when"]), ["statements", 4, "when"]);
    assert.deepEqual(place(["bodies", 1]), ["bodies", 1]);
  });

  test("locate maps several and nested omitted entries back to their declaration paths, and defaultRank returns ordered defaults", (): void => {
    const innerGroup: IAutoMovieStagingStatement = {
      type: "group",
      id: "nested",
      statements: [asks("bad-nested-0", at("nowhere")), asks("good-nested", at("start")), asks("bad-nested-2", at("nowhere"))],
    };
    const staging = stageSixLegged([START, asks("bad-outer", at("nowhere")), innerGroup, asks("tail", at("start"))]);
    const { value } = mended(staging);
    assert.deepEqual(AutoMovieKinematicsStagingReading.locate({ staging: value, segments: ["statements", 0] }), ["statements", 0]);
    assert.deepEqual(AutoMovieKinematicsStagingReading.locate({ staging: value, segments: ["statements", 1, "statements", 0, "when"] }), ["statements", 2, "statements", 1, "when"]);
    assert.deepEqual(AutoMovieKinematicsStagingReading.locate({ staging: value, segments: ["statements", 2, "when"] }), ["statements", 3, "when"]);
    const segments = ["statements", 1, "when"] as const;
    assert.equal(AutoMovieKinematicsStagingReading.locate({
      staging: { ...value, leftOut: [] }, segments,
    }), segments);
    const rel = AutoMovieKinematicsStagingReading.defaultRank({ of: "relation" });
    const clr = AutoMovieKinematicsStagingReading.defaultRank({ of: "clearance" });
    const bal = AutoMovieKinematicsStagingReading.defaultRank({ of: "balance" });
    const oth = AutoMovieKinematicsStagingReading.defaultRank({ of: "other" });
    assert.ok(rel < clr && clr < bal && bal < oth);
  });

  test("a number outside its range is read as the nearest one inside", (): void => {
    const cycle: IAutoMovieStagingStatement = {
      type: "cycle", id: "steps", from: at("start"), until: { type: "passes", count: 3 }, period: { prefers: 1 },
      members: [{ phase: 0, statements: [{ type: "instant", id: "down" }] }],
    };
    for (const [pass, taken] of [[3, 2], [-4, 0]] as const) {
      const { value } = mended(stageSixLegged([START, cycle, asks("beyond", { type: "instant", id: "down", pass })]));
      const down = value.statements.find(({ address }) => address.path.at(-1) === "down" && address.passes[0] === taken);
      assert.equal(value.statements.at(-1)?.from, down?.from);
      assert.equal(value.leftOut, undefined);
    }
  });

  test("a body without a place stands at the origin of the world", (): void => {
    const staging: IAutoMovieStaging = stageSixLegged([START]);
    const { errors, value } = mended({ ...staging, bodies: staging.bodies.map(({ start, ...body }) => (body.id === "walker" || start === undefined ? body : { ...body, start })) });
    assert.deepEqual(errors.map(({ kind, segments }) => [kind, segments]), [["missing", ["bodies", 1, "start"]]]);
    const { start } = value.bodies[1]!;
    assert.deepEqual(start?.place, { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } });
    assert.ok(start?.in.type === "fixed" && start.in.body === -1);
  });

  test("a body that goes on from an earlier motion needs no place", (): void => {
    const staging: IAutoMovieStaging = stageSixLegged([START]);
    const rigs = Object.fromEntries(staging.bodies.map(({ id, rig }) => [id, acceptStaged(AutoMovieKinematicsRigAdmission.admit({ rig: rig as IAutoMovieRig }))]));
    const placeless: IAutoMovieStaging = { ...staging, bodies: staging.bodies.map(({ start, ...body }) => (body.id === "walker" || start === undefined ? body : { ...body, start })) };
    assert.equal(acceptStaged(readStaging({ staging: placeless, rigs, goesOn: ["walker"] })).bodies[1]!.start, null);
    assert.equal(readStaging({ staging: placeless, rigs, goesOn: ["ground"] }).success, false);
  });

  test("keys follow each other for each coordinate alone, in the order of the seconds that are stated", (): void => {
    const key = (of: string, moment: IAutoMovieInstantReference) => ({ at: moment, values: [{ of, axis: "turn", value: 5 }] });
    const keys: IAutoMovieStagingStatement = {
      type: "keys", id: "bends", body: "walker", pace: { type: "keyed" },
      keys: [key("upper-0", at("start")), key("upper-0", at("late")), key("upper-1", at("start", 0.3)), key("upper-0", at("start", 0.2)), key("upper-1", at("late", 0.4))],
    };
    // The instant is declared behind the keys that name it.
    const { durations, statements } = acceptStaged(read(stageSixLegged([START, keys, { type: "instant", id: "late", bounds: [{ after: at("start"), least: 0.5, most: 0.5 }] }])));
    const [start, late] = [statements[0]!.from, statements.at(-1)!.from];
    const offset = (from: number, seconds: number): number => durations.find((one) => one.from === from && one.least === seconds && one.most === seconds)!.to;
    const follows = durations.flatMap(({ from, to, least, statement }) => (statement?.path[0] === "bends" && least > 0 && Number.isFinite(least) ? [[from, to].join()] : []));
    const [second, third, last] = [offset(start, 0.2), offset(start, 0.3), offset(late, 0.4)];
    for (const [from, to] of [[start, second], [second, late], [third, last]]) assert.ok(follows.includes([from, to].join()));
    for (const [from, to] of [[late, third], [late, second], [third, second]]) assert.ok(follows.includes([from, to].join()) === false);
  });

  test.each([["relation", 0, 0], ["relation", null, 0.001], ["goal", 0, 0], ["goal", null, 0.001]] as const)(
    "a %s that sets out at most %s s before its wish asks for %s s",
    (type, most, least): void => {
      const approach = { from: at("start") };
      const frame = { type: "body", body: "walker", frame: "tip-0" } as const;
      const wish: IAutoMovieStagingStatement = type === "goal"
        ? { type, id: "wish", when: { type: "moment", at: at("met") }, approach, aim: { type: "frame", frame, in: { type: "world" } } }
        : { type, id: "wish", during: { type: "interval", from: at("met"), to: at("met", 1) }, a: frame, b: { type: "world" }, meet: "frames", begin: { over: 0, approach } };
      // The instant is declared behind the statement that names it.
      const met: IAutoMovieStagingStatement = { type: "instant", id: "met", bounds: [{ after: at("start"), least: 0, ...(most === null ? {} : { most }) }] };
      const { durations, statements } = acceptStaged(read(stageSixLegged([START, wish, met])));
      const [start, end] = [statements[0]!.from, statements.at(-1)!.from];
      assert.equal(Math.max(...durations.flatMap((one) => (one.from === start && one.to === end ? [one.least] : []))), least);
    },
  );

  test("a cycle that nothing bounds runs once", (): void => {
    const { errors, value } = mended(stageSixLegged([START, { type: "instant", id: "stop", bounds: [{ after: at("start"), least: 3 }] }, {
      type: "cycle", id: "steps", from: at("start"), until: { type: "moment", at: at("stop"), pass: "finished" }, period: { least: 0.4 },
      members: [{ phase: 0, statements: [{ type: "instant", id: "down" }] }],
    }]));
    assert.deepEqual(errors.map(({ kind }) => kind), ["missing"]);
    assert.deepEqual(idsOf(value), ["start", "stop", "steps/down"]);
  });

  test.each([4, 8])("%i cycles one behind the other count the passes that the time of each can hold", (count): void => {
    // Each stop lies at most i + 1 s behind the one before, and its cycle starts half a second after that one.
    const statements = Array.from({ length: count }, (_, i): IAutoMovieStagingStatement[] => {
      const from = i ? `stop${i - 1}` : "start";
      return [
        { type: "instant", id: `stop${i}`, bounds: [{ after: at(from), least: 1, most: i + 1 }] },
        {
          type: "cycle", id: `steps${i}`, from: at(from, 0.5), until: { type: "moment", at: at(`stop${i}`), pass: "cut" },
          period: { least: 0.25 }, members: [{ phase: 0, statements: [{ type: "instant", id: "down" }] }],
        },
      ];
    }).flat();
    const { cycles } = acceptStaged(read(stageSixLegged([START, ...statements])));
    // Four passes fit into each second.
    assert.deepEqual(cycles.map(({ passes }) => passes), Array.from({ length: count }, (_, i) => 4 * (i + 0.5)));
  });

  test("a field that nothing reads is left out alone", (): void => {
    const { value } = mended(stageSixLegged([START, Object.assign({ colour: "red" }, asks("asks", at("start")))]));
    assert.deepEqual(idsOf(value), ["start", "asks"]);
    assert.deepEqual(value.leftOut, [["statements", 1, "colour"]]);
  });

  test("two wishes that disagree are both kept, and a speed without its error is no error", (): void => {
    const wish = (id: string, frame: string, overlap: number, speed: boolean): IAutoMovieStagingStatement => ({
      type: "goal", id, when: { type: "moment", at: at("start", 1) }, rank: 500, approach: { from: at("start"), overlap },
      aim: {
        type: "frame", frame: { type: "body", body: "walker", frame }, in: { type: "world" },
        ...(speed ? { velocity: { linear: { x: 0, y: 3, z: 4 } } } : {}),
      },
    });
    const { errors, value } = mended(stageSixLegged([START, wish("one", "tip-0", 1, false), wish("two", "upper-0", 0, false)]));
    assert.deepEqual(errors.map(({ kind, segments }) => [kind, segments]), [
      ["range", ["statements", 1, "approach", "overlap"]],
      ["conflict", ["statements", 2, "approach"]],
    ]);
    assert.deepEqual(idsOf(value), ["start", "one", "two"]);
    assert.equal(value.leftOut, undefined);

    const answer: Answer = read(stageSixLegged([START, wish("one", "tip-0", 0, true)]));
    assert.ok(answer.success);
    const [, goal] = answer.value.staging.statements;
    // A hundredth of five metres a second.
    assert.ok(goal?.type === "goal" && goal.aim.type === "frame");
    const { speedTolerance } = goal.aim;
    assert.ok(typeof speedTolerance === "number" && Math.abs(speedTolerance - 0.05) < 1e-4);
    assert.deepEqual(answer.warnings?.map(({ kind, segments }) => [kind, segments]), [["missing", ["statements", 1, "aim", "speedTolerance"]]]);
  });

  test("no body that can be read gives no value", (): void => {
    const staging: IAutoMovieStaging = stageSixLegged([START]);
    const answer: Answer = readStaging({ staging, rigs: { ground: null, walker: null } });
    assert.equal(answer.success, false);
    assert.equal(answer.value, null);
  });

  test("any single wrong value of a staging ends in an answer that tells it", (): void => {
    for (const sound of [PERSON_LIFTS_STAGING, EXCAVATOR_DIGS_STAGING])
      for (const { path, wrong: staging } of listWrongValues(sound, (path) => ["type", "meet", "side", "location", "rig"].includes(`${path.at(-1)}`))) {
        const { value, success, ...told }: Answer = read(staging, sound);
        const name: string = path.join(".");
        assert.notEqual(value, null, name);
        assert.ok(value!.bodies.length > 0, name);
        const errors = "errors" in told ? told.errors : [];
        if (value!.leftOut !== undefined) assert.ok(errors.length > 0, name);
        // Each finding names something that the declaration has, or a field that it could have.
        for (const { segments } of errors) assert.equal(typeof valueAt(staging, segments.slice(0, -1)), "object", `${name}: ${segments.join(".")}`);
        for (const place of value!.leftOut ?? []) assert.notEqual(valueAt(staging, place), undefined, `${name}: ${place.join(".")}`);
      }
  });
});

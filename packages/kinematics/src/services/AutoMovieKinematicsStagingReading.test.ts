import type {
  IAutoMovieDirections,
  IAutoMovieFrameReference,
  IAutoMovieInstantReference,
  IAutoMovieResolvedDecision,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedStaging,
  IAutoMovieResolvedStatement,
  IAutoMovieRig,
  IAutoMovieRigidTransform,
  IAutoMovieRigSolid,
  IAutoMovieRigSurface,
  IAutoMovieStaging,
  IAutoMovieStagingApproach,
  IAutoMovieStagingBase,
  IAutoMovieStagingNumber,
  IAutoMovieStagingPredicate,
  IAutoMovieStagingStatement,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { addFrameEnds } from "../internal/staging-reading/addFrameEnds";
import { frameBodyIds } from "../internal/staging-reading/frameBodyIds";
import { trailsFrame } from "../internal/staging-reading/trailsFrame";
import { EXCAVATOR_DIGS_STAGING } from "../internal/test/EXCAVATOR_DIGS_STAGING";
import { HORSE_TROTS_STAGING } from "../internal/test/HORSE_TROTS_STAGING";
import { PERSON_LIFTS_STAGING } from "../internal/test/PERSON_LIFTS_STAGING";
import { acceptStaged } from "../internal/test/acceptStaged";
import { readStaged } from "../internal/test/readStaged";
import { refuseStaged } from "../internal/test/refuseStaged";
import { stageCord } from "../internal/test/stageCord";
import { stageSixLegged } from "../internal/test/stageSixLegged";
import { AutoMovieKinematicsMomentTimes } from "./AutoMovieKinematicsMomentTimes";
import { AutoMovieKinematicsTreeSweep } from "./AutoMovieKinematicsTreeSweep";

const at = (id: string, offset?: number): IAutoMovieInstantReference => ({ type: "instant", id, ...(offset === undefined ? {} : { offset }) });
const START: IAutoMovieStagingStatement = { type: "instant", id: "start", at: { type: "second", second: 0 } };
const stands: IAutoMovieStagingPredicate = {
  type: "within", measure: { type: "distance", from: { type: "world" }, to: { type: "body", body: "walker", frame: "hub" } }, within: { most: 9 },
};
const asks = (id: string, moment: IAutoMovieInstantReference): IAutoMovieStagingStatement => ({ type: "condition", id, when: { type: "moment", at: moment }, that: stands });

/** Every number of some frames that are fixed to links or to the world. */
function flat(frames: readonly IAutoMovieResolvedFrame[]): readonly number[] {
  return frames.flatMap((frame) => {
    assert.ok(frame.type === "fixed");
    const { position, rotation } = frame.transform;
    // Both signs of a quaternion are one turn.
    const sign: number = Math.sign([rotation.w, rotation.x, rotation.y, rotation.z].find((value) => Math.abs(value) > 1e-9) ?? 1);
    return [frame.body, frame.link, frame.site, position.x, position.y, position.z, ...[rotation.x, rotation.y, rotation.z, rotation.w].map((value) => sign * value)];
  });
}

function near(actual: readonly number[], expected: readonly number[], error: number): void {
  assert.equal(actual.length, expected.length);
  actual.forEach((value, index) => assert.ok(Math.abs(value - expected[index]!) <= error, `${index}: ${value} is not ${expected[index]}`));
}

describe("Reading of a staging", (): void => {
  test.each([4, 8])("only opted-in zero durations fix the time of %i moments", (count) => {
    const terms = [{ value: 0.3 }, { value: -0.3 }];
    const zero = { type: "sum", terms } as const;
    const statements = Array.from({ length: count }, (_, i): IAutoMovieStagingStatement => ({
      type: "instant", id: "wish" + i,
      bounds: [{
        after: at("start"), least: 0,
        prefers: i % 4 === 0 ? 0 : i % 4 === 3 ? { type: "sum", terms: [{ value: 0.3 }] } : zero,
        exactZero: i % 4 !== 2,
      }],
    }));
    const read = acceptStaged(readStaged({
      ...PERSON_LIFTS_STAGING, statements: [START, ...statements], end: at("wish" + (count - 1)),
    }));
    const found = read.durations.filter(({ statement }) => statement?.path[0]?.startsWith("wish"));
    assert.equal(found.length, count);
    for (const [i, duration] of found.entries()) {
      const exact = i % 4 < 2;
      assert.equal(duration.least, 0);
      assert.equal(duration.most, exact ? 0 : Infinity);
      assert.equal(duration.prefers, exact ? null : i % 4 === 3 ? 0.3 : 0);
    }
    assert.deepEqual(terms, [{ value: 0.3 }, { value: -0.3 }]);
  });

  const stagings: readonly IAutoMovieStaging[] = [PERSON_LIFTS_STAGING, HORSE_TROTS_STAGING, EXCAVATOR_DIGS_STAGING];

  test("three stagings of unlike rigs are read without a name left", (): void => {
    for (const staging of stagings) {
      const read: IAutoMovieResolvedStaging = acceptStaged(readStaged(staging));
      assert.deepEqual(read.bodies.map((body) => body.id), staging.bodies.map((body) => body.id));
      for (const statement of read.statements) {
        assert.ok(statement.from < read.moments.length && statement.to < read.moments.length);
        for (const moment of statement.moments) assert.ok(moment >= 0 && moment < read.moments.length);
      }
      assert.deepEqual(read.moments.slice(0, 2).map((moment) => moment.side), ["begin", "end"]);
    }
  });

  test("a wish without a rank gets the one of its kind", (): void => {
    const read: IAutoMovieResolvedStaging = acceptStaged(readStaged(PERSON_LIFTS_STAGING));
    const rank = (id: string): number | null | undefined =>
      read.statements.find((statement) => statement.address.path.at(-1) === id)?.rank;
    assert.equal(rank("holds"), 100);
    assert.equal(rank("high"), 1000);
    assert.equal(rank("stands"), null);
  });

  test("a stated rank replaces the default", (): void => {
    const statements = PERSON_LIFTS_STAGING.statements.map((statement): IAutoMovieStagingStatement =>
      statement.type === "goal" ? { ...statement, rank: 250 } : statement);
    const read: IAutoMovieResolvedStaging = acceptStaged(readStaged({ ...PERSON_LIFTS_STAGING, statements }));
    assert.equal(read.statements.find((statement) => statement.address.path.at(-1) === "high")?.rank, 250);
  });

  test("each pass of a cycle has its own moments", (): void => {
    const statements = HORSE_TROTS_STAGING.statements.map((statement): IAutoMovieStagingStatement =>
      statement.type === "cycle" ? { ...statement, until: { type: "passes", count: 3 } } : statement);
    const read: IAutoMovieResolvedStaging = acceptStaged(readStaged({ ...HORSE_TROTS_STAGING, statements }));
    const bears = read.statements.filter((statement) => statement.address.path.at(-1) === "hind-left-bears");
    assert.deepEqual(bears.map((statement) => statement.address.passes), [[0], [1], [2]]);
    assert.equal(new Set(bears.map((statement) => statement.from)).size, 3);
  });

  test("a share of several joints becomes all of its coordinates", (): void => {
    const read: IAutoMovieResolvedStaging = acceptStaged(readStaged(HORSE_TROTS_STAGING));
    const [use] = read.statements.find((statement) => statement.address.path.at(-1) === "nod")?.coordinates ?? [];
    assert.equal(use?.coordinates.length, 2);
    assert.deepEqual([...(use?.shares ?? [])], [0.6, 0.4]);
  });

  test("unknown names are all reported in the author's order", (): void => {
    const statements = EXCAVATOR_DIGS_STAGING.statements.map((statement): IAutoMovieStagingStatement => {
      if (statement.type === "relation") return { ...statement, b: { type: "body", body: "excavator", frame: "no-site" } };
      if (statement.type === "condition")
        return { ...statement, that: { type: "within", measure: { type: "power", body: "nobody" }, within: { most: 1 } } };
      return statement;
    });
    const reasons: readonly string[] = refuseStaged(readStaged({ ...EXCAVATOR_DIGS_STAGING, statements })).map((error) => error.reason);
    assert.equal(reasons.length, 3);
    assert.match(reasons[0] ?? "", /no-site/);
    assert.match(reasons[1] ?? "", /no-site/);
    assert.match(reasons[2] ?? "", /nobody/);
  });

  test("a body that nothing places is told", (): void => {
    const bodies = PERSON_LIFTS_STAGING.bodies.map(({ start, ...body }) => (body.id === "person" || !start ? body : { ...body, start }));
    const statements = PERSON_LIFTS_STAGING.statements.filter((statement) => statement.type === "instant");
    const errors = refuseStaged(readStaged({ ...PERSON_LIFTS_STAGING, bodies, statements }));
    assert.ok(errors.some((error) => error.kind === "missing" && error.reason.includes("person")));
  });

  test("a body begins with the frame that its start names at the stated place", (): void => {
    const staging: IAutoMovieStaging = stageSixLegged([START]);
    const [found] = staging.bodies.flatMap((body) => (body.start && body.id === "walker" ? [{ ...body, start: body.start }] : []));
    assert.ok(found !== undefined);
    const begin = (start: Partial<typeof found.start>): IAutoMovieResolvedStaging => acceptStaged(readStaged({
      ...staging,
      bodies: staging.bodies.map((body) => (body.id === "walker" ? { ...found, start: { ...found.start, ...start } } : body)),
    }));
    const at: IAutoMovieRigidTransform = { position: { x: 1, y: 2, z: 3 }, rotation: { x: 0, y: 1, z: 0, w: 0 } };
    // The same turn of a joint that lies between the root and the frame.
    const values = [{ of: "upper-0", axis: "turn" as const, value: 20 }];
    const read: IAutoMovieResolvedStaging = begin({ frame: "lower-0", place: at, values });
    const index: number = read.bodies.findIndex(({ id }) => id === "walker");
    const { rig, start } = read.bodies[index]!;
    assert.ok(start !== null);
    const link: number = rig.links.findIndex(({ id }) => id === "lower-0");
    const swept = AutoMovieKinematicsTreeSweep.sweep({ rig, pose: { body: index, root: start.place, values: start.values, velocity: null, rates: null }, want: {} });
    assert.ok(swept.success);
    near([...swept.value.frames.subarray(7 * link, 7 * link + 3)], [1, 2, 3], 1e-12);
    const rotation = swept.value.frames.subarray(7 * link + 3, 7 * link + 7);
    near([rotation[0]!, Math.abs(rotation[1]!), rotation[2]!, rotation[3]!], [0, 1, 0, 0], 1e-12);
    assert.notDeepEqual(start.place, begin({ place: at, values }).bodies[index]!.start!.place);
    assert.ok(refuseStaged(readStaged({
      ...staging,
      bodies: staging.bodies.map((body) => (body.id === "walker" ? { ...found, start: { ...found.start, frame: "nothing" } } : body)),
    })).some(({ segments }) => segments.at(-1) === "frame"));
  });

  test("the passes of a cycle want the time in which a frame covers a way", (): void => {
    const strides = (metres: number, body: string = "walker"): ReturnType<typeof readStaged> => readStaged(stageSixLegged([START, {
      type: "cycle", id: "strides", from: at("start"), until: { type: "passes", count: 3 },
      period: { least: 0.2, prefers: { type: "way", frame: { type: "body", body, frame: "hub" }, in: { type: "world" }, metres } },
      members: [{ phase: 0, statements: [{ type: "instant", id: "mark" }] }],
    }]));
    const wishes = (read: IAutoMovieResolvedStaging): readonly unknown[] => read.durations.flatMap(({ prefers }) => (prefers !== null && typeof prefers === "object" && prefers.type === "way" ? [prefers.metres] : []));
    assert.deepEqual(wishes(acceptStaged(strides(0.7))), [0.7, 0.7, 0.7]);
    assert.ok(refuseStaged(strides(0)).some(({ segments }) => segments.at(-1) === "metres"));
    assert.ok(refuseStaged(strides(0.7, "nobody")).some(({ segments }) => segments.includes("prefers")));
  });

  test("a cycle inside of a mirrored member lasts by the way of the image", (): void => {
    const sites = (count: number): readonly number[] => acceptStaged(readStaged(stageSixLegged([START, {
      type: "cycle", id: "once", from: at("start"), until: { type: "passes", count: 1 }, period: { prefers: 1 },
      members: [{
        phase: 0, symmetries: Array.from({ length: count }, () => ({ body: "walker", symmetry: "next" })),
        statements: [{
          type: "cycle", id: "strides", from: at("start"), until: { type: "passes", count: 1 },
          period: { least: 0.2, prefers: { type: "way", frame: { type: "body", body: "walker", frame: "tip-2" }, in: { type: "world" }, metres: 0.7 } },
          members: [{ phase: 0, statements: [{ type: "instant", id: "mark" }] }],
        }],
      }],
    }]))).durations.flatMap(({ prefers }) => (prefers !== null && typeof prefers === "object" && prefers.type === "way" && prefers.frame.type === "fixed" ? [prefers.frame.site] : []));
    assert.deepEqual([sites(0), sites(1), sites(6)], [[2], [3], [2]]);
  });

  test("a body rejects loose dynamics simulates entries as unsupported and accepts empty or omitted lists", (): void => {
    const staging: IAutoMovieStaging = stageCord([START]);
    const wish = (simulates?: readonly string[]): IAutoMovieStaging => ({
      ...staging,
      bodies: staging.bodies.map((body) => (body.id === "line" && simulates ? { ...body, simulates } : body)),
    });
    const of = (read: IAutoMovieResolvedStaging): readonly number[] | undefined => read.bodies.find(({ id }) => id === "line")!.simulates;
    assert.equal(of(acceptStaged(readStaged(wish()))), undefined);
    assert.deepEqual(of(acceptStaged(readStaged(wish([])))), []);
    assert.deepEqual(refuseStaged(readStaged(wish(["cord"]))).map(({ kind, segments }) => [kind, ...segments.slice(-2)]), [["unsupported", "simulates", 0]]);
    assert.deepEqual(refuseStaged(readStaged(wish(["cord", "post"]))).map(({ kind, segments }) => [kind, ...segments.slice(-2)]), [
      ["unsupported", "simulates", 0],
      ["unsupported", "simulates", 1],
    ]);
  });

  test("the order of the statements changes neither one of them nor its moments", (): void => {
    const sign = (staging: IAutoMovieStaging): readonly string[] => {
      const read: IAutoMovieResolvedStaging = acceptStaged(readStaged(staging));
      const moment = (index: number): string => {
        const { statement, side, second, between } = read.moments[index]!;
        return JSON.stringify([statement, side, second, between && [moment(between.from), moment(between.to), between.share]]);
      };
      return [
        ...read.statements.map((one) => JSON.stringify([one.address, moment(one.from), moment(one.to), one.rank, one.statement, one.frames.map((frame) => frame.type)])),
        ...read.durations.map((one) => JSON.stringify([moment(one.from), moment(one.to), `${one.least} ${one.most}`, one.prefers, one.statement])),
      ].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
    };
    const { statements } = PERSON_LIFTS_STAGING;
    const expected: readonly string[] = sign(PERSON_LIFTS_STAGING);
    statements.forEach((_, first) => {
      const turned = [...statements.slice(first), ...statements.slice(0, first)];
      assert.deepEqual(sign({ ...PERSON_LIFTS_STAGING, statements: turned }), expected);
      assert.deepEqual(sign({ ...PERSON_LIFTS_STAGING, statements: turned.reverse() }), expected);
    });
  });

  test("a member of a cycle begins at its share of each pass", (): void => {
    for (const count of [1, 2, 7]) {
      const phases: readonly number[] = [0, 0.5, 0.9];
      const read: IAutoMovieResolvedStaging = acceptStaged(readStaged(stageSixLegged([START, {
        type: "cycle", id: "steps", from: at("start"), until: { type: "passes", count }, period: { least: 1, most: 1 },
        members: phases.map((phase, index) => ({ phase, statements: [{ type: "instant", id: `down-${index}` }] })),
      }])));
      // With a period of one second pass k begins at the second k.
      const begins: readonly number[] = read.moments.flatMap(({ side, statement }, index) => (side === "begin" && statement !== null ? [index] : []));
      const second = (moment: number): number => {
        const { between, second: stated } = read.moments[moment]!;
        if (between !== null) return (1 - between.share) * second(between.from) + between.share * second(between.to);
        return stated ?? 1 + begins.indexOf(moment);
      };
      const downs = read.statements.filter((one) => one.address.passes.length === 1);
      assert.equal(downs.length, 3 * count);
      for (const { address: { path, passes }, from } of downs) {
        const [first] = read.durations.filter((one) => one.to === from && one.statement !== null);
        assert.equal(first?.least, 0);
        assert.ok(Math.abs(second(first?.from ?? 0) - ((passes[0] ?? 0) + (phases[Number(path[1]?.slice(5))] ?? 0))) < 1e-3);
      }
    }
  });

  test("a group missing from another pass puts the finding on later", () => {
    for (const later of [-1, 1]) {
      const choice: IAutoMovieStagingStatement = {
        type: "choice", id: "c", at: at("start"),
        groups: [
          { id: "taken", when: stands, statements: [
            { type: "group", id: "g", statements: [
              { type: "instant", id: "t" },
              asks("test", { type: "instant", id: "t", later }),
            ] },
          ] },
          { id: "other", statements: [] },
        ],
      };
      const staging = stageSixLegged([START, {
        type: "cycle", id: "steps", from: at("start"), until: { type: "passes", count: 2 },
        period: { least: 1, most: 1 }, members: [{ phase: 0, statements: [choice] }],
      }]);
      const decisions = (groups: readonly number[]): IAutoMovieResolvedDecision[] =>
        groups.map((group, pass) => ({ type: "taken", address: { path: ["steps", "c"], passes: [pass] }, groups: [group] }));
      const result = readStaged(staging, decisions(later > 0 ? [0, 1] : [1, 0]));
      const errors = refuseStaged(result);
      const missing = errors.filter((error) => error.segments.at(-1) === "later");
      assert.equal(missing.length, 1);
      assert.equal(missing[0]!.kind, "unsupported");
      assert.equal(missing[0]!.value, later);
      assert.ok(result.value);
      assert.deepEqual(result.value.leftOut, [missing[0]!.segments]);
      acceptStaged(readStaged(staging, decisions([0, 0])));
    }
  });

  test("a pass is named from either end, and one that does not run gives the edge of the cycle", (): void => {
    const cycle: IAutoMovieStagingStatement = {
      type: "cycle", id: "steps", from: at("start"), until: { type: "passes", count: 3 }, period: { prefers: 1 },
      members: [{
        phase: 0,
        statements: [
          { type: "instant", id: "down" },
          asks("before", { type: "instant", id: "down", later: -1 }), asks("after", { type: "instant", id: "down", later: 1 }),
        ],
      }],
    };
    const read: IAutoMovieResolvedStaging = acceptStaged(readStaged(stageSixLegged([
      START, cycle, asks("first", { type: "instant", id: "down", pass: 0 }), asks("last", { type: "instant", id: "down", pass: -1 }),
    ])));
    const of = (id: string, pass?: number): number =>
      read.statements.find(({ address: { path, passes } }) => path.at(-1) === id && passes[0] === pass)?.from ?? NaN;
    assert.equal(of("first"), of("down", 0));
    assert.equal(of("last"), of("down", 2));
    assert.equal(of("before", 2), of("down", 1));
    assert.equal(of("after", 0), of("down", 1));
    assert.equal(of("before", 0), of("start"));
    assert.equal(read.moments[of("after", 2)]?.side, "begin");
    for (const pass of [3, -4, 0.5])
      assert.equal(refuseStaged(readStaged(stageSixLegged([START, cycle, asks("beyond", { type: "instant", id: "down", pass })]))).length, 1);
    const [outside] = refuseStaged(readStaged(stageSixLegged([START, cycle, asks("outside", at("down"))])));
    assert.equal(outside?.kind, "reference");
  });

  test("a mirror read twice changes nothing, and once it puts every place on the other side", (): void => {
    const goal: IAutoMovieStagingStatement = {
      type: "goal", id: "reaches", when: { type: "moment", at: at("start") },
      aim: {
        type: "frame", frame: { type: "body", body: "person", frame: "left-sole" },
        in: { type: "offset", from: { type: "body", body: "person", frame: "pelvis" }, by: { position: { x: 0.3, y: -1, z: 0.2 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
      },
      by: [{ body: "person", of: "left-thigh", axis: "y" }],
    };
    const through = (count: number): IAutoMovieResolvedStatement => {
      const read: IAutoMovieResolvedStaging = acceptStaged(readStaged({
        ...PERSON_LIFTS_STAGING,
        end: at("start", 1),
        statements: [START, {
          type: "cycle", id: "once", from: at("start"), until: { type: "passes", count: 1 }, period: { prefers: 1 },
          members: [{ phase: 0, symmetries: Array.from({ length: count }, () => ({ body: "person", symmetry: "other-side" })), statements: [goal] }],
        }],
      }));
      return read.statements.find((one) => one.address.path.at(-1) === "reaches")!;
    };
    const rest = (frame: IAutoMovieResolvedFrame | undefined): readonly number[] => {
      assert.ok(frame?.type === "fixed");
      // Every link of this rig stands unturned at rest, so its places add up.
      const rig = acceptStaged(readStaged(PERSON_LIFTS_STAGING)).bodies[1]!.rig;
      const place: number[] = [frame.transform.position.x, frame.transform.position.y, frame.transform.position.z];
      for (let link: number = frame.link; link > 0; link = rig.links[link]!.parent) {
        const { x, y, z } = rig.rig.joints![rig.links[link]!.joint]!.frame.position;
        [x, y, z].forEach((value, axis) => (place[axis]! += value));
      }
      return place;
    };
    const [none, once, twice] = [through(0), through(1), through(2)];
    near(flat(twice.frames), flat(none.frames), 1e-4);
    assert.deepEqual(twice.coordinates, none.coordinates);
    none.frames.forEach((frame, index) => {
      const [x = NaN, y = NaN, z = NaN] = rest(frame);
      near(rest(once.frames[index]), [-x, y, z], 1e-4);
    });
    const coordinates = acceptStaged(readStaged(PERSON_LIFTS_STAGING)).bodies[1]!.rig.coordinates;
    assert.equal(coordinates[once.coordinates[0]?.coordinates[0] ?? 0]?.of, "right-thigh");
  });

  test("the image of a way turns to the other side, and a tie names the other joint", (): void => {
    const pelvis: IAutoMovieFrameReference = { type: "body", body: "person", frame: "pelvis" };
    const sole: IAutoMovieFrameReference = { type: "body", body: "person", frame: "left-sole" };
    const during = { type: "interval", from: at("start"), to: at("start", 1) } as const;
    const relation: IAutoMovieStagingStatement = { type: "relation", id: "beside", during, a: pelvis, b: sole, meet: "frames", hold: { y: { type: "open" } } };
    const inside: readonly IAutoMovieStagingStatement[] = [{
      type: "path", id: "swings", during, pace: { type: "even", ramp: 0 },
      course: {
        type: "route", frame: sole, in: pelvis, pieces: [{ kind: "turn", radius: 1, angle: 40, rise: 0.1 }],
        attitude: { type: "along", axis: { x: 0, y: 0, z: 1 }, upright: { x: 0, y: 1, z: 0 }, heading: 5, bank: 10 },
      },
    }, {
      type: "coupling", id: "tied", during,
      tie: {
        type: "sum", range: { least: 0, most: 0 },
        terms: [
          { coordinate: { type: "coordinate", coordinate: { body: "person", of: "left-thigh", axis: "y" } }, factor: 1 },
          { coordinate: { type: "direction", relation: "beside", direction: "x" }, factor: 2 },
          { coordinate: { type: "direction", relation: "beside", direction: "y" }, factor: 3 },
        ],
      },
    }];
    const through = (count: number, mirrored: boolean) => {
      const { statements } = acceptStaged(readStaged({
        ...PERSON_LIFTS_STAGING,
        end: at("start", 1),
        statements: [START, ...(mirrored ? [] : [relation]), {
          type: "cycle", id: "once", from: at("start"), until: { type: "passes", count: 1 }, period: { prefers: 1 },
          members: [{
            phase: 0, symmetries: Array.from({ length: count }, () => ({ body: "person", symmetry: "other-side" })),
            statements: [...(mirrored ? [relation] : []), ...inside],
          }],
        }],
      }));
      const find = (id: string) => statements.find((one) => one.address.path.at(-1) === id)!.statement;
      return { way: find("swings"), tie: find("tied") };
    };
    const { way, tie } = through(1, true);
    assert.ok(way.type === "path" && way.course.type === "route" && way.course.attitude.type === "along");
    assert.deepEqual(way.course.pieces, [{ kind: "turn", radius: 1, angle: -40, rise: 0.1 }]);
    assert.deepEqual([way.course.attitude.heading, way.course.attitude.bank], [-5, -10]);
    const factors = (statement: typeof tie): readonly (readonly [string, number])[] => {
      assert.ok(statement.type === "coupling" && statement.tie.type === "sum");
      return statement.tie.terms.map(({ coordinate, factor }) => [coordinate.type === "coordinate" ? coordinate.coordinate.of : coordinate.direction, factor]);
    };
    assert.deepEqual(factors(tie), [["right-thigh", -1], ["x", -2], ["y", 3]]);
    // The directions of a relation that is not mirrored with the tie stay.
    assert.deepEqual(factors(through(1, false).tie), [["right-thigh", -1], ["x", 2], ["y", 3]]);
    assert.deepEqual(through(2, true), through(0, true));
  });

  test("a delay below 0 is told, and the frame is read without it", (): void => {
    const read = (seconds: number) => readStaged(stageSixLegged([START, {
      type: "goal", id: "follows", when: { type: "moment", at: at("start") },
      aim: { type: "frame", frame: { type: "body", body: "walker", frame: "tip-2" }, in: { type: "delayed", frame: { type: "body", body: "walker", frame: "hub" }, seconds } },
    }]));
    const refused = read(-0.5);
    const errors = refuseStaged(refused);
    assert.ok(refused.value);
    assert.deepEqual(refused.value.statements.at(-1)!.frames, acceptStaged(read(0)).statements.at(-1)!.frames);
    assert.deepEqual(errors.map(({ kind, segments }) => [kind, segments.at(-1)]), [["range", "seconds"]]);
    const [frame] = acceptStaged(read(0.5)).statements.at(-1)!.frames.filter((one) => one.type === "derived");
    assert.ok(frame?.rule.type === "delayed" && frame.rule.seconds === 0.5 && frame.of[0]?.type === "fixed");
  });

  test("a turn by a sixth read six times changes nothing", (): void => {
    const goal: IAutoMovieStagingStatement = {
      type: "goal", id: "reaches", when: { type: "moment", at: at("start") }, by: [{ body: "walker", of: "lower-2", axis: "turn" }],
      aim: { type: "frame", frame: { type: "body", body: "walker", frame: "tip-2" }, in: { type: "body", body: "walker", frame: "hub" } },
    };
    const through = (count: number): IAutoMovieResolvedStatement => acceptStaged(readStaged(stageSixLegged([START, {
      type: "cycle", id: "once", from: at("start"), until: { type: "passes", count: 1 }, period: { prefers: 1 },
      members: [{ phase: 0, symmetries: Array.from({ length: count }, () => ({ body: "walker", symmetry: "next" })), statements: [goal] }],
    }]))).statements.at(-1)!;
    near(flat(through(6).frames), flat(through(0).frames), 1e-4);
    const [frame] = through(1).frames.filter((one) => one.type === "fixed" && one.site >= 0);
    assert.ok(frame?.type === "fixed" && frame.site === 3);
  });

  test("the step of a cycle carries what is stated in the same frame of a rule, and nothing else", (): void => {
    const still = { x: 0, y: 0, z: 0, w: 1 };
    const left: IAutoMovieFrameReference = { type: "held", frame: { type: "body", body: "walker", frame: "hub" }, at: at("start") };
    const beside = (from: IAutoMovieFrameReference, z: number): IAutoMovieFrameReference => ({ type: "offset", from, by: { position: { x: 0, y: 0, z }, rotation: still } });
    // The step is stated half a turn about, so it leads back along z.
    const turned: IAutoMovieFrameReference = { type: "offset", from: left, by: { position: { x: 0, y: 0, z: 5 }, rotation: { x: 0, y: 1, z: 0, w: 0 } } };
    for (const [axes, along] of [[left, 0.3], [turned, -0.3]] as const) {
      const wishes = { bare: left, moved: beside(left, 0.2), other: beside({ ...left, at: at("start", 1) }, 0.2) };
      const { statements }: IAutoMovieResolvedStaging = acceptStaged(readStaged(stageSixLegged([START, {
        type: "cycle", id: "steps", from: at("start"), until: { type: "passes", count: 3 }, period: { prefers: 1 },
        shift: { in: axes, by: { position: { x: 0, y: 0, z: 0.3 }, rotation: still } },
        members: [{ phase: 0, statements: Object.entries(wishes).map(([id, frame]) => ({
          type: "goal", id, when: { type: "moment", at: { type: "edge", statement: "steps", side: "begin" } },
          aim: { type: "frame", frame: { type: "body", body: "walker", frame: "tip-0" }, in: frame },
        })) }],
      }])));
      const places = (id: string): readonly number[] => statements.filter(({ address }) => address.path.at(-1) === id).map(({ frames }) => {
        const target = frames.find((one) => one.type === "derived");
        assert.ok(target?.type === "derived");
        return target.rule.type === "offset" ? target.rule.by.position.z : 0;
      });
      near(places("bare"), [0, along, 2 * along], 1e-9);
      near(places("moved"), [0.2, 0.2 + along, 0.2 + 2 * along], 1e-9);
      near(places("other"), [0.2, 0.2, 0.2], 1e-9);
    }
  });

  test("the step of a cycle carries a place along a screw", (): void => {
    const half: number = Math.PI / 12;
    const read: IAutoMovieResolvedStaging = acceptStaged(readStaged(stageSixLegged([START, {
      type: "cycle", id: "steps", from: at("start"), until: { type: "passes", count: 500 }, period: { prefers: 1 },
      shift: { in: { type: "body", body: "ground", frame: "top" }, by: { position: { x: 0, y: 0.1, z: 0.7 }, rotation: { x: 0, y: Math.sin(half), z: 0, w: Math.cos(half) } } },
      members: [{ phase: 0, statements: [{ type: "goal", id: "reaches", when: { type: "interval", from: { type: "edge", statement: "steps", side: "begin" }, to: { type: "edge", statement: "steps", side: "end" } },
        aim: { type: "frame", frame: { type: "body", body: "walker", frame: "hub" }, in: { type: "body", body: "ground", frame: "top" } } }] }],
    }])));
    // Turns of 30 degrees lie on a circle: its centre is the point that one step leaves in place.
    const [cos, sin] = [Math.cos(2 * half), Math.sin(2 * half)];
    const z: number = 0.35, x: number = (0.35 * sin) / (1 - cos);
    const goals = read.statements.filter((one) => one.statement.type === "goal");
    assert.equal(goals.length, 500);
    goals.forEach(({ frames }, pass) => {
      const [c, s] = [Math.cos(2 * half * pass), Math.sin(2 * half * pass)];
      const target = frames.find((one) => one.type === "fixed" && one.body === 0);
      assert.ok(target?.type === "fixed");
      near([target.transform.position.x, target.transform.position.y, target.transform.position.z], [x - c * x - s * z, 0.1 * pass, z + s * x - c * z], 1e-4);
    });
  });

  test("a place on a surface is measured along it", (): void => {
    const place = (body: string, frame: string, along: number, across?: number): ReturnType<typeof readStaged> => readStaged({
      ...PERSON_LIFTS_STAGING,
      statements: [...PERSON_LIFTS_STAGING.statements, {
        type: "goal", id: "there", when: { type: "moment", at: at("start") },
        aim: { type: "frame", in: { type: "world" }, frame: { type: "body", body, frame, at: { along, ...(across === undefined ? {} : { across }) } } },
      }],
    });
    const move = (answer: ReturnType<typeof readStaged>): readonly number[] => {
      const frame = acceptStaged(answer).statements.at(-1)?.frames.find((one) => one.type === "fixed" && one.body >= 0);
      assert.ok(frame?.type === "fixed");
      return [frame.transform.position.x, frame.transform.position.y, frame.transform.position.z];
    };
    near(move(place("crate", "handle", 0.03)), [0.03, 0.3, 0], 1e-4);
    // The site under the crate looks down, so its third axis points against that of the crate.
    near(move(place("crate", "under", 0.1, 0.05)), [0.1, 0, -0.05], 1e-4);
    assert.equal(refuseStaged(place("crate", "handle", 0.06))[0]?.kind, "range");
    assert.equal(refuseStaged(place("crate", "under", 0.1, 0.2))[0]?.kind, "range");
    assert.equal(refuseStaged(place("person", "palm", 0.01)).length, 1);
  });

  test("a choice takes each group as often as its weight says", (): void => {
    const passes: number = 8000;
    const { statements } = acceptStaged(readStaged(stageSixLegged([START, {
      type: "cycle", id: "steps", from: at("start"), until: { type: "passes", count: passes }, period: { prefers: 1 },
      members: [{ phase: 0, statements: [{
        type: "choice", id: "which", seed: 7, at: { type: "edge", statement: "steps", side: "begin" },
        groups: [1, 2, 5].map((weight) => ({ id: `of-${weight}`, weight, statements: [asks("asks", { type: "edge", statement: "steps", side: "begin" })] })),
      }] }],
    }])));
    for (const weight of [1, 2, 5]) {
      const share: number = weight / 8;
      const taken: number = statements.filter((one) => one.address.path.includes(`of-${weight}`)).length;
      assert.ok(Math.abs(taken / passes - share) < 4 * Math.sqrt((share * (1 - share)) / passes));
    }
  });

  test("a moment that follows from itself is told with its ring", (): void => {
    const ring = (id: string, other: string): IAutoMovieStagingStatement => ({
      type: "condition", id, that: stands, when: { type: "interval", from: { type: "edge", statement: other, side: "begin", offset: 1 }, to: null },
    });
    const alone = refuseStaged(readStaged(stageSixLegged([START, ring("one", "one")])));
    assert.ok(alone.every(({ kind }) => kind === "cycle") && alone.length > 0);
    const [both] = refuseStaged(readStaged(stageSixLegged([START, ring("one", "two"), ring("two", "one")])));
    assert.match(both?.reason ?? "", /"one".*"two"|"two".*"one"/);
  });

  test("the ids of a group are its own", (): void => {
    const group = (id: string): IAutoMovieStagingStatement => ({
      type: "group", id, statements: [{ type: "instant", id: "done", bounds: [{ after: at("start"), least: 1 }] }, asks("inner", at("done"))],
    });
    const statements: readonly IAutoMovieStagingStatement[] = [START, group("first"), group("second")];
    const read: IAutoMovieResolvedStaging = acceptStaged(readStaged(stageSixLegged([...statements, asks("outer", at("first/done"))])));
    const of = (path: string): number => read.statements.find((one) => one.address.path.join("/") === path)?.from ?? NaN;
    assert.equal(of("outer"), of("first/done"));
    assert.equal(of("second/inner"), of("second/done"));
    assert.notEqual(of("first/inner"), of("second/inner"));
    assert.equal(refuseStaged(readStaged(stageSixLegged([...statements, asks("outer", at("done"))])))[0]?.kind, "reference");
  });

  test("a manner moves the place of a wish in the axes of its frame", (): void => {
    const read: IAutoMovieResolvedStaging = acceptStaged(readStaged(stageSixLegged([
      START,
      { type: "manner", id: "careless", body: "walker", during: { type: "interval", from: at("start"), to: null }, shift: { place: { x: 0.05 } } },
      {
        type: "goal", id: "reaches", when: { type: "moment", at: at("start", 1) },
        aim: {
          type: "frame", frame: { type: "body", body: "walker", frame: "tip-0" },
          in: { type: "offset", from: { type: "world" }, by: { position: { x: 1, y: 0, z: 2 }, rotation: { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 } } },
        },
      },
    ])));
    const target = read.statements.at(-1)?.frames.find((one) => one.type === "fixed" && one.body === -1);
    assert.ok(target?.type === "fixed");
    near([target.transform.position.x, target.transform.position.y, target.transform.position.z], [1, 0, 1.95], 1e-4);
  });

  test("a number that depends on the body is read from its rig", (): void => {
    const number = (value: IAutoMovieStagingNumber, name?: number): number => {
      const read: IAutoMovieResolvedStaging = acceptStaged(readStaged(stageSixLegged([
        START,
        ...(name === undefined ? [] : [{
          type: "manner" as const, id: "how", body: "walker", during: { type: "interval" as const, from: at("start"), to: null }, values: [{ name: "care", value: name }],
        }]),
        { type: "keys", id: "bends", body: "walker", pace: { type: "keyed" }, keys: [{ at: at("start"), values: [{ of: "upper-0", axis: "turn", value }] }] },
      ])));
      const last = read.statements.at(-1)?.statement;
      return last?.type === "keys" ? last.keys[0]?.values[0]?.value ?? NaN : NaN;
    };
    const body = (frame: string) => ({ type: "body" as const, body: "walker", frame });
    const table: IAutoMovieStagingNumber = { type: "table", by: "care", rows: [{ at: 0, value: 10 }, { at: 2, value: 30 }], otherwise: 7 };
    near([
      number({ type: "range", coordinate: { body: "walker", of: "upper-0", axis: "turn" }, share: 0.25 }),
      // Opposite hips stand 0.8 m apart.
      number({ type: "length", from: body("upper-0"), to: body("upper-3"), share: 0.5 }),
      number(table), number(table, 0.5), number(table, -3), number(table, 9),
    ], [-30, 0.4, 7, 15, 10, 30], 1e-4);
    for (const as of ["time", "speed"] as const) {
      const rejected = readStaged(stageSixLegged([
        START,
        { type: "keys", id: "bends", body: "walker", pace: { type: "keyed" }, keys: [{ at: at("start"), values: [{ of: "upper-0", axis: "turn", value: { type: "pendulum", as, length: 0.4, share: 2 } }] }] },
      ]));
      assert.equal(rejected.success, false);
      if (!rejected.success) assert.ok(rejected.errors.some((e) => e.kind === "unsupported"));
    }
  });

  test("a tabled and a drawn share of a length are the same part of a small and of a large body", (): void => {
    const read = (scale: number, value: IAutoMovieStagingNumber): number => {
      const staging: IAutoMovieStaging = stageSixLegged([
        START,
        { type: "manner", id: "how", body: "walker", during: { type: "interval", from: at("start"), to: null }, values: [{ name: "care", value: 0.5 }] },
        { type: "keys", id: "bends", body: "walker", pace: { type: "keyed" }, keys: [{ at: at("start"), values: [{ of: "upper-0", axis: "turn", value }] }] },
      ]);
      const bodies = staging.bodies.map((body) => {
        if (body.id !== "walker" || body.rig.type !== "rig") return body;
        const joints = body.rig.joints?.map((joint) => {
          const { x, y, z } = joint.frame.position;
          return { ...joint, frame: { ...joint.frame, position: { x: scale * x, y: scale * y, z: scale * z } } };
        });
        return { ...body, rig: { ...body.rig, ...(joints === undefined ? {} : { joints }) } };
      });
      const last = acceptStaged(readStaged({ ...staging, bodies })).statements.at(-1)?.statement;
      assert.ok(last?.type === "keys");
      return last.keys[0]!.values[0]!.value;
    };
    const drawn: IAutoMovieStagingNumber = { type: "drawn", law: "even", mean: 0.5, deviation: 0.2, per: "occurrence", key: "part", seed: 11 };
    const table: IAutoMovieStagingNumber = { type: "table", by: "care", rows: [{ at: 0, value: 0.1 }, { at: 1, value: 0.5 }] };
    const part: number = read(1, drawn);
    assert.ok(part !== 0.5 && Math.abs(part - 0.5) <= 0.2);
    for (const [share, expected] of [[table, 0.3], [drawn, part]] as const)
      for (const scale of [0.05, 1, 12]) {
        // Opposite hips stand 0.8 m apart at a scale of 1.
        const value: number = read(scale, {
          type: "length", from: { type: "body", body: "walker", frame: "upper-0" }, to: { type: "body", body: "walker", frame: "upper-3" }, share,
        });
        assert.ok(Math.abs(value / (0.8 * scale) - expected) < 1e-9, `${share.type} at ${scale}: ${value}`);
      }
  });

  test("the error of a place may be a share of a length of the body that it asks", (): void => {
    const read = (share: number) => readStaged(stageSixLegged([START, {
      type: "goal", id: "reaches", when: { type: "moment", at: at("start") },
      aim: {
        type: "frame", frame: { type: "body", body: "walker", frame: "tip-2" }, in: { type: "world" },
        tolerance: { distance: { type: "length", from: { type: "body", body: "walker", frame: "hub" }, to: { type: "body", body: "walker", frame: "tip-2" }, share } },
      },
    }]));
    const errorOf = (share: number): number => {
      const { statement } = acceptStaged(read(share)).statements.at(-1)!;
      assert.ok(statement.type === "goal" && statement.aim.type === "frame");
      return statement.aim.tolerance?.distance ?? NaN;
    };
    assert.ok(errorOf(0.01) > 0 && Math.abs(errorOf(0.02) - 2 * errorOf(0.01)) < 1e-12);
    // The hip is 0.4 m from the hub. The two segments incline by -20 and 50 degrees.
    const angle = Math.PI / 180;
    const radial = 0.4 + 0.5 * Math.cos(20 * angle) + 0.6 * Math.cos(50 * angle);
    const drop = 0.6 * Math.sin(50 * angle) - 0.5 * Math.sin(20 * angle);
    near([errorOf(0.01)], [0.01 * Math.sqrt(radial * radial + drop * drop)], 1e-12);
    assert.ok(refuseStaged(read(0)).some(({ segments }) => segments.includes("tolerance")));
  });

  test("a base takes over in seconds from a geometric body measure or until a moment, and rejects pendulum timing", (): void => {
    const bend = (ramp: IAutoMovieStagingBase["ramp"]): readonly [IAutoMovieResolvedStaging, IAutoMovieResolvedStatement] => {
      const read: IAutoMovieResolvedStaging = acceptStaged(readStaged(stageSixLegged([START, {
        type: "base", id: "bends", body: "walker", during: { type: "interval", from: at("start"), to: null }, pace: { type: "keyed" }, ramp,
        keys: [{ at: at("start"), values: [{ of: "upper-0", axis: "turn", value: 10 }] }],
      }])));
      return [read, read.statements.at(-1)!];
    };
    const rejected = readStaged(stageSixLegged([START, {
      type: "base", id: "bends", body: "walker", during: { type: "interval", from: at("start"), to: null }, pace: { type: "keyed" },
      ramp: { type: "pendulum", as: "time", length: 0.4, share: 2 },
      keys: [{ at: at("start"), values: [{ of: "upper-0", axis: "turn", value: 10 }] }],
    }]));
    assert.equal(rejected.success, false);
    if (!rejected.success) assert.ok(rejected.errors.some((e) => e.kind === "unsupported"));
    const [, { statement: sized, moments: named }] = bend({
      type: "length", from: { type: "body", body: "walker", frame: "upper-0" }, to: { type: "body", body: "walker", frame: "upper-3" }, share: 0.5,
    });
    assert.ok(sized.type === "base" && typeof sized.ramp === "number");
    near([sized.ramp], [0.4], 1e-9);
    const [read, { moments, from, to }] = bend(at("start", 0.5));
    assert.equal(moments.length, named.length + 1);
    const over: number = moments.at(-1)!;
    assert.ok(read.durations.some((one) => one.from === from && one.to === over && one.least === 0.5 && one.most === 0.5));
    assert.ok(read.durations.some((one) => one.from === over && one.to === to && one.least === 0));
  });

  test("a coordinate that begins later or moves beside keeps its own bounds", (): void => {
    const own = (coordinate: string, later: number): IAutoMovieStagingApproach => ({
      from: at("start"),
      own: [{
        coordinate: { body: "walker", of: coordinate, axis: "turn" }, later,
        beside: [{ from: at("start", 0.2), to: at("start", 0.3), change: 10 }],
      }],
    });
    const reach = (approach: IAutoMovieStagingApproach): ReturnType<typeof readStaged> => readStaged(stageSixLegged([START, {
      type: "goal", id: "reaches", when: { type: "moment", at: at("start", 1) }, approach,
      aim: { type: "frame", frame: { type: "body", body: "walker", frame: "tip-0" }, in: { type: "world" } },
    }]));
    for (const later of [0.12, -0.1]) {
      const read: IAutoMovieResolvedStaging = acceptStaged(reach(own("upper-0", later)));
      const goal: IAutoMovieResolvedStatement = read.statements.at(-1)!;
      const start: number = read.statements[0]!.from;
      assert.ok(read.durations.some((one) => one.from === start && one.to === goal.to && one.least === later + 0.001));
      assert.ok(read.durations.some(({ from, to, least }) => least === 0.001 && from !== start && to !== goal.to));
    }
    const twice: IAutoMovieStagingApproach = own("upper-0", 0.1);
    assert.deepEqual(refuseStaged(reach({ ...twice, own: [...twice.own!, ...twice.own!] })).map(({ kind }) => kind), ["duplicate"]);
  });

  test("a wish that names no begin of its approach takes time, unless it is wanted at the begin", (): void => {
    const read = (when: IAutoMovieInstantReference): IAutoMovieResolvedStaging => acceptStaged(readStaged(stageSixLegged([
      START, { type: "instant", id: "free" }, {
        type: "goal", id: "reaches", when: { type: "moment", at: when },
        aim: { type: "frame", frame: { type: "body", body: "walker", frame: "tip-0" }, in: { type: "world" } },
      },
    ])));
    const bounded = ({ durations, statements }: IAutoMovieResolvedStaging): boolean =>
      durations.some(({ from, to, least }) => from === 0 && to === statements.at(-1)!.to && least === 0.001);
    assert.ok(bounded(read(at("free"))));
    assert.equal(bounded(read(at("start"))), false);
  });

  test("a staging that ends where it begins is one pose", (): void => {
    const read: IAutoMovieResolvedStaging = acceptStaged(readStaged({
      ...PERSON_LIFTS_STAGING, end: at("start"),
      statements: PERSON_LIFTS_STAGING.statements.filter(({ id }) => id === "start" || id.endsWith("stands")),
    }));
    assert.ok(read.durations.every(({ least }) => least <= 0));
    assert.ok(read.durations.some(({ from, to, least }) => from === 0 && to === 1 && least === 0));
  });

  test("wishes without a rank follow the text", (): void => {
    const keys: IAutoMovieStagingStatement = { type: "keys", id: "bends", body: "walker", pace: { type: "keyed" }, keys: [{ at: at("start"), values: [{ of: "upper-0", axis: "turn", value: 5 }] }] };
    const read: IAutoMovieResolvedStaging = acceptStaged(readStaged(stageSixLegged([START, ...["c", "a", "b"].map((id) => ({ ...keys, id }))])));
    assert.deepEqual(read.statements.slice(1).map(({ rank }) => rank), [1000, 1001, 1002]);
  });

  test("two wishes of one rank for one moment come to a joint that both move by one approach", (): void => {
    const wish = (id: string, frame: string, rank: number | undefined, approach: IAutoMovieStagingApproach): IAutoMovieStagingStatement => ({
      type: "goal", id, when: { type: "moment", at: at("start", 1) }, approach, ...(rank === undefined ? {} : { rank }),
      aim: { type: "frame", frame: { type: "body", body: "walker", frame }, in: { type: "world" } },
    });
    const slow: IAutoMovieStagingApproach = { from: at("start") };
    const early: IAutoMovieStagingApproach = { from: at("start"), overlap: 0 };
    const read = (...wishes: readonly IAutoMovieStagingStatement[]) => readStaged(stageSixLegged([START, ...wishes]));
    const [error, ...others] = refuseStaged(read(wish("one", "tip-0", 500, slow), wish("two", "upper-0", 500, early)));
    assert.deepEqual([error?.kind, error?.segments, others.length], ["conflict", ["statements", 2, "approach"], 0]);
    assert.match(error?.reason ?? "", /"one".*"two"/);
    acceptStaged(read(wish("one", "tip-0", 500, slow), wish("two", "upper-0", 500, slow)));
    acceptStaged(read(wish("one", "tip-0", undefined, slow), wish("two", "upper-0", undefined, early)));
    // Two legs share the root and no joint.
    acceptStaged(read(wish("one", "tip-0", 500, slow), wish("two", "tip-1", 500, early)));
    const own = (coordinate: string): IAutoMovieStagingApproach => ({ from: at("start"), own: [{ coordinate: { body: "walker", of: coordinate, axis: "turn" }, later: 0.1 }] });
    // A time of its own for one joint says nothing of the joints that both share.
    acceptStaged(read(wish("one", "tip-0", 500, slow), wish("two", "tip-1", 500, own("upper-1"))));
    assert.equal(refuseStaged(read(wish("one", "tip-0", 500, slow), wish("two", "upper-0", 500, own("upper-0")))).length, 1);
  });

  test("a wish for an attitude alone that forgets to open its place is told so", (): void => {
    const open = { type: "open" as const };
    const warned = (hold: IAutoMovieDirections, touches: boolean): readonly unknown[] => {
      const result = readStaged(stageSixLegged([START, ...[
        ...(touches ? [{ id: "touches", frame: "tip-0", hold: {} }] : []), { id: "leans", frame: "hub", hold },
      ].map(({ id, frame, hold: own }): IAutoMovieStagingStatement => ({
        type: "goal", id, when: { type: "moment", at: at("start", 1) },
        aim: { type: "frame", frame: { type: "body", body: "walker", frame }, in: { type: "world" }, hold: own },
      }))]));
      acceptStaged(result);
      return (result.warnings ?? []).map(({ segments, value }) => [segments.slice(2), value]);
    };
    const turnY = { type: "held" as const, value: 20 };
    assert.deepEqual(warned({ turnY }, true), [[["aim", "hold"], "x, y, z"]]);
    assert.deepEqual(warned({ turnY }, false), []);
    assert.deepEqual(warned({ x: open, y: open, z: open, turnY }, true), []);
    assert.deepEqual(warned({}, true), []);
  });

  test("a root that is stated without a frame counts from a way or from the begin of its body", (): void => {
    const base: IAutoMovieStagingStatement = {
      type: "base", id: "moves", body: "person", during: { type: "interval", from: at("start"), to: null }, keys: [], pace: { type: "keyed" },
      root: { keys: [{ at: at("start"), place: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } }] },
    };
    const staging: IAutoMovieStaging = { ...PERSON_LIFTS_STAGING, statements: [...PERSON_LIFTS_STAGING.statements, base] };
    acceptStaged(readStaged(staging));
    const bodies = staging.bodies.map(({ start, ...body }) => (body.id === "person" || !start ? body : { ...body, start }));
    assert.deepEqual(refuseStaged(readStaged({ ...staging, bodies })).map(({ kind, segments }) => [kind, segments.slice(2)]), [["missing", ["root", "in"]]]);
  });

  test("a condition that joins none is a warning where it stands", (): void => {
    const empty: IAutoMovieStagingStatement = {
      type: "condition", id: "asks", when: { type: "moment", at: at("start") },
      that: { type: "any", of: [stands, { type: "not", of: { type: "all", of: [] } }] },
    };
    const { warnings = [] } = readStaged(stageSixLegged([START, empty]));
    assert.deepEqual(warnings.map(({ segments }) => segments), [["statements", 1, "that", "of", 1, "of", "of"]]);
  });

  test("two rigs that state unlike numbers for one pair of materials are told", (): void => {
    const pair = (staging: IAutoMovieStaging, values: readonly number[]): IAutoMovieStaging => ({
      ...staging,
      bodies: staging.bodies.map((body, index) => (body.rig.type !== "rig" || values[index] === undefined ? body : {
        ...body, rig: { ...body.rig, materials: [...(body.rig.materials ?? []), { id: `m${index}` }, ...(index === 0 ? [{ id: "rubber", pairs: [{ with: "stone", friction: values[index]! }] }] : [{ id: "stone", pairs: [{ with: "rubber", friction: values[index]! }] }])] },
      })),
    });
    const [error] = refuseStaged(readStaged(pair(PERSON_LIFTS_STAGING, [0.9, 0.8])));
    assert.equal(error?.kind, "conflict");
    assert.match(error?.expected ?? "", /0\.9/);
    acceptStaged(readStaged(pair(PERSON_LIFTS_STAGING, [0.9, 0.9])));
  });

  test("every fault is told at once, in the order of the staging", (): void => {
    const faults = Array.from({ length: 10 }, (_, index) => asks(`asks-${index}`, at(`missing-${index}`)));
    const errors = refuseStaged(readStaged(stageSixLegged([START, ...faults])));
    assert.deepEqual(errors.map(({ value }) => value), faults.map((_, index) => `missing-${index}`));
  });

  test("no name has a meaning", (): void => {
    for (const staging of stagings) {
      const ids: Map<string, string> = new Map();
      const collect = (value: unknown): void => {
        if (typeof value !== "object" || value === null) return;
        for (const [key, inner] of Object.entries(value)) {
          if (key === "id" && typeof inner === "string" && ids.has(inner) === false) ids.set(inner, `q${(ids.size * 7919) % 1009}z`);
          collect(inner);
        }
      };
      const rename = (value: unknown, key: string): unknown => {
        if (typeof value === "string") return ["type", "kind", "motion", "meet", "file", "side"].includes(key) ? value : ids.get(value) ?? value;
        if (Array.isArray(value)) return value.map((inner) => rename(inner, key));
        if (typeof value !== "object" || value === null) return value;
        return Object.fromEntries(Object.entries(value).map(([name, inner]) => [name, rename(inner, name)]));
      };
      const numbers = (one: IAutoMovieStaging): string => {
        const { moments, durations, statements } = acceptStaged(readStaged(one));
        return JSON.stringify({ moments, durations, statements }, (_, value: unknown) => (typeof value === "string" ? "" : value));
      };
      collect(staging);
      assert.equal(numbers(rename(staging, "") as IAutoMovieStaging), numbers(staging));
    }
  });

  test("a machine with six legs walks from its declaration alone", (): void => {
    const half: readonly (readonly number[])[] = [[0, 2, 4], [1, 3, 5]];
    const read: IAutoMovieResolvedStaging = acceptStaged(readStaged(stageSixLegged([START, {
      type: "cycle", id: "walk", from: at("start"), until: { type: "passes", count: 10 }, period: { prefers: 1 },
      shift: { in: { type: "world" }, by: { position: { x: 0, y: 0, z: 0.3 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
      members: half.map((legs, member) => ({
        phase: member / 2,
        statements: [
          { type: "instant", id: `down-${member}` }, { type: "instant", id: `up-${member}`, bounds: [{ after: at(`down-${member}`), least: 0.4 }] },
          ...legs.map((leg): IAutoMovieStagingStatement => ({
            type: "relation", id: `leg-${leg}`, meet: "frames", during: { type: "interval", from: at(`down-${member}`), to: at(`up-${member}`) },
            a: { type: "offset", from: { type: "world" }, by: { position: { x: 0.9 * Math.sin((leg * Math.PI) / 3), y: 0, z: 0.9 * Math.cos((leg * Math.PI) / 3) }, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
            b: { type: "body", body: "walker", frame: `tip-${leg}` },
          })),
        ],
      })),
    }])));
    const relations = read.statements.filter(({ statement }) => statement.type === "relation");
    assert.equal(relations.length, 60);
    for (const leg of [0, 1, 2, 3, 4, 5]) {
      const places = relations.filter(({ address }) => address.path.at(-1) === `leg-${leg}`).map(({ frames: [frame] }) => (frame?.type === "fixed" ? frame.transform.position.z : NaN));
      assert.ok(Math.abs(places.at(-1)! - places[0]! - 2.7) < 1e-4);
    }
  });

  test("a field that nothing reads is told", (): void => {
    const unread: IAutoMovieStagingStatement = Object.assign({ colour: "red" }, asks("asks", at("start")));
    const [error, ...others] = refuseStaged(readStaged(stageSixLegged([START, unread])));
    assert.equal(error?.kind, "unsupported");
    assert.deepEqual(error?.segments, ["statements", 1, "colour"]);
    assert.equal(others.length, 0);
  });

  test("a cycle until a moment has the passes that its bounds can need", (): void => {
    const run = (pass: "finished" | "cut", most: number | undefined, least: number | undefined, decided?: readonly IAutoMovieResolvedDecision[]): ReturnType<typeof readStaged> =>
      readStaged(stageSixLegged([
        START, { type: "instant", id: "stop", bounds: [{ after: at("start"), least: 3, ...(most === undefined ? {} : { most }) }] },
        {
          type: "cycle", id: "steps", from: at("start"), until: { type: "moment", at: at("stop"), pass },
          period: least === undefined ? { prefers: 0.5 } : { least }, members: [{ phase: 0, statements: [{ type: "instant", id: "down" }] }],
        },
      ]), decided);
    for (const pass of ["finished", "cut"] as const) {
      const { cycles, statements, moments }: IAutoMovieResolvedStaging = acceptStaged(run(pass, 5, 0.4));
      const stop: number = statements.find(({ address }) => address.path[0] === "stop")!.from;
      // Five seconds hold twelve passes of 0.4 s and a half.
      assert.deepEqual(cycles.map(({ until, passes, begins }) => [until, passes, begins.length]), [[stop, 13, 14]]);
      const downs = statements.filter(({ address }) => address.path[0] === "steps");
      assert.deepEqual(downs.map(({ address }) => address.passes), Array.from({ length: 13 }, (_, index) => [index]));
      for (const { cuts } of downs) assert.deepEqual([...cuts], pass === "cut" ? [stop] : []);
      cycles[0]?.begins.forEach((moment, index) => {
        if (index > 0) assert.deepEqual(moments[moment]?.statement, { path: ["steps"], passes: [index] });
      });
    }
    const ran: IAutoMovieResolvedStaging = acceptStaged(run("finished", 5, 0.4, [{ type: "run", address: { path: ["steps"], passes: [] }, passes: 8 }]));
    assert.equal(ran.statements.filter(({ address }) => address.path[0] === "steps").length, 8);
    assert.equal(ran.cycles.length, 0);
    for (const endless of [run("cut", undefined, 0.4), run("cut", 5, undefined)]) assert.deepEqual(refuseStaged(endless).map(({ kind }) => kind), ["missing"]);
  });

  test("what is called off owns its begin and its end", (): void => {
    const { statements, moments, durations }: IAutoMovieResolvedStaging = acceptStaged(readStaged(stageSixLegged([
      START, { type: "instant", id: "stop", bounds: [{ after: at("start"), least: 1, most: 2 }] },
      { type: "instant", id: "late", bounds: [{ after: at("start"), least: 3 }] },
      {
        type: "group", id: "all", until: at("stop"),
        statements: [{ type: "condition", id: "asks", that: stands, when: { type: "interval", from: at("start"), to: at("late") } }],
      },
      asks("outer", { type: "edge", statement: "all/asks", side: "end" }),
    ])));
    const of = (path: string): IAutoMovieResolvedStatement => statements.find(({ address }) => address.path.join("/") === path)!;
    const inner: IAutoMovieResolvedStatement = of("all/asks");
    assert.deepEqual([...inner.cuts], [of("stop").from]);
    assert.equal(of("outer").cuts.length, 0);
    assert.equal(of("outer").from, inner.to);
    assert.deepEqual(moments[inner.to]?.statement, inner.address);
    for (const [named, own] of [[of("start").from, inner.from], [of("late").from, inner.to]] as const) {
      assert.notEqual(named, own);
      assert.deepEqual(durations.filter(({ from, to }) => from === named && to === own).map(({ least, most }) => [least, most]).filter(([least, most]) => least === 0 && most === 0), [[0, 0]]);
    }
  });

  test("an event may cut what it reads, and may not begin it", (): void => {
    const bends = (from: IAutoMovieInstantReference, to: IAutoMovieInstantReference): IAutoMovieStagingStatement => ({
      type: "keys", id: "bends", body: "walker", pace: { type: "keyed" },
      keys: [from, to].map((moment, index) => ({ at: moment, values: [{ of: "upper-0", axis: "turn", value: 10 * index }] })),
    });
    const hits = (that: IAutoMovieStagingPredicate): IAutoMovieStagingStatement => ({ type: "instant", id: "hits", at: { type: "event", that, after: at("start") } });
    const cut: IAutoMovieResolvedStaging = acceptStaged(readStaged(stageSixLegged([
      START, hits({ type: "active", statement: "all/bends" }), { type: "group", id: "all", until: at("hits"), statements: [bends(at("start"), at("start", 2))] },
    ])));
    assert.equal(cut.statements.at(-1)?.cuts.length, 1);
    assert.deepEqual(refuseStaged(readStaged(stageSixLegged([START, hits({ type: "active", statement: "bends" }), bends(at("hits"), at("hits", 1))]))).map(({ kind }) => kind), ["cycle"]);

    // How far something has moved since a moment.
    const moved = (since: IAutoMovieInstantReference): IAutoMovieStagingPredicate => {
      const frame = { type: "body" as const, body: "walker", frame: "tip-0" };
      return { type: "within", measure: { type: "distance", from: { type: "held", frame, at: since }, to: frame }, within: { least: 0.1 } };
    };
    acceptStaged(readStaged(stageSixLegged([START, hits(moved(at("start")))])));
    assert.deepEqual(refuseStaged(readStaged(stageSixLegged([START, hits(moved(at("hits")))]))).map(({ kind }) => kind), ["cycle"]);
  });

  test("a choice may ask about a later moment that it does not change", (): void => {
    const choice = (body: "walker" | "ground", frame: string, moves: number): ReturnType<typeof readStaged> => readStaged(stageSixLegged([START, {
      type: "choice", id: "which", at: at("start", 1),
      groups: [{
        id: "one", statements: [{ type: "keys", id: "bends", body: "walker", pace: { type: "keyed" }, keys: [{ at: at("start", moves), values: [{ of: "upper-0", axis: "turn", value: 5 }] }] }],
        when: { type: "within", measure: { type: "distance", from: { type: "world" }, to: { type: "held", frame: { type: "body", body, frame }, at: at("start", 2) } }, within: { most: 3 } },
      }],
    }]));
    acceptStaged(choice("ground", "top", 1.5));
    acceptStaged(choice("walker", "tip-0", 2.5));
    assert.deepEqual(refuseStaged(choice("walker", "tip-0", 1.5)).map(({ kind }) => kind), ["cycle"]);
  });

  test("a choice with a condition is listed until it was decided", (): void => {
    const which: IAutoMovieStagingStatement = {
      type: "choice", id: "which", at: at("start"),
      groups: [{ id: "one", when: stands, statements: [asks("asks", at("start", 1))] }, { id: "two", statements: [] }],
    };
    const read = (...groups: readonly (readonly number[])[]): IAutoMovieResolvedStaging =>
      acceptStaged(readStaged(stageSixLegged([START, which]), groups.map((taken) => ({ type: "taken", address: { path: ["which"], passes: [] }, groups: taken }))));
    const [open] = read().choices;
    const start: number | undefined = read().statements[0]?.from;
    assert.deepEqual(open?.when.map((condition) => condition?.from ?? null), [start, null]);
    // The choice waits at a moment of its own, which stays when it was decided.
    for (const staging of [read(), read([0, 1]), read([1])]) {
      const own: number = staging.moments.findIndex(({ statement, side }) => side === "begin" && statement?.path.join("/") === "which");
      assert.equal(own, open?.moment);
      assert.ok(staging.durations.some(({ from, to, least, most }) => from === start && to === own && least === 0 && most === 0));
    }
    assert.deepEqual(open?.groups.map((group) => group.map(({ address }) => address.path.join("/"))), [["which/one/asks"], []]);
    assert.equal(read().statements.length, 1);
    assert.deepEqual(read([0, 1]).statements.map(({ address }) => address.path.join("/")), ["start", "which/one/asks"]);
    for (const none of [read([1]), read([])]) assert.deepEqual([none.statements.length, none.choices.length], [1, 0]);
  });

  test("what a group could cause has moments behind those of the staging", (): void => {
    const which = (id: string, later: number): IAutoMovieStagingStatement => ({
      type: "choice", id, at: at("start"),
      groups: [{
        id: "one", statements: [asks("asks", at("start", 10 + later))],
        when: { type: "within", measure: { type: "distance", from: { type: "world" }, to: { type: "held", frame: { type: "body", body: "ground", frame: "top" }, at: at("start", later) } }, within: { most: 3 } },
      }],
    });
    const { moments, choices }: IAutoMovieResolvedStaging = acceptStaged(readStaged(stageSixLegged([START, which("first", 1), which("second", 2)])));
    assert.equal(choices.length, 2);
    for (const { when, groups } of choices) {
      assert.ok(when[0]!.frames.every((frame) => frame.type !== "derived" || frame.moment < moments.length));
      assert.ok(groups[0]![0]!.from >= moments.length);
    }
  });

  test("a choice in a cycle asks at the moment of each pass", (): void => {
    const { choices, durations }: IAutoMovieResolvedStaging = acceptStaged(readStaged(stageSixLegged([START, {
      type: "cycle", id: "steps", from: at("start"), until: { type: "passes", count: 3 }, period: { prefers: 1 },
      members: [{ phase: 0, statements: [
        { type: "instant", id: "down", bounds: [{ after: { type: "edge", statement: "steps", side: "begin" }, least: 0.1 }] },
        { type: "choice", id: "which", at: at("down"), groups: [{ id: "one", when: stands, statements: [] }] },
      ] }],
    }])));
    assert.deepEqual(choices.map(({ address }) => address), [0, 1, 2].map((pass) => ({ path: ["steps", "which"], passes: [pass] })));
    assert.equal(new Set(choices.map(({ moment }) => moment)).size, 3);
    for (const { moment, when } of choices)
      assert.ok(durations.some(({ from, to, least, most }) => from === when[0]?.from && to === moment && least === 0 && most === 0));
  });

  test("the wanted seconds of a cycle may follow a curve over moments", (): void => {
    const staging = (id: string): IAutoMovieStaging => stageSixLegged([START, { type: "instant", id: "last", bounds: [{ after: at("start"), least: 9 }] }, {
      type: "cycle", id: "steps", from: at("start"), until: { type: "passes", count: 3 },
      period: { prefers: { keys: [{ at: at("start"), value: 1.2 }, { at: at(id), value: 0.6, rate: 0.1 }] } },
      members: [{ phase: 0, statements: [asks("asks", { type: "edge", statement: "steps", side: "begin" })] }],
    }]);
    const { durations, statements }: IAutoMovieResolvedStaging = acceptStaged(readStaged(staging("last")));
    const of = (id: string): number => statements.find(({ address }) => address.path.join("/") === id)!.from;
    const wishes = durations.flatMap(({ prefers }) => (prefers === null ? [] : [prefers]));
    assert.deepEqual(wishes, Array.from({ length: 3 }, () => ({
      type: "curve", keys: [{ moment: of("start"), value: 1.2, rate: null }, { moment: of("last"), value: 0.6, rate: 0.1 }],
    })));
    assert.deepEqual(refuseStaged(readStaged(staging("nowhere"))).map(({ kind }) => kind), ["reference"]);
  });

  test("a draw leaves out the groups that cannot be taken", (): void => {
    const passes: number = 8000;
    const shares = (seed: number | undefined): readonly number[] => {
      const { statements } = acceptStaged(readStaged(stageSixLegged([START, {
        type: "cycle", id: "steps", from: at("start"), until: { type: "passes", count: passes }, period: { prefers: 1 },
        members: [{ phase: 0, statements: [{
          type: "choice", id: "which", ...(seed === undefined ? {} : { seed }), at: { type: "edge", statement: "steps", side: "begin" },
          groups: [1, 2, 5].map((weight) => ({ id: `of-${weight}`, when: stands, weight, statements: [asks("asks", { type: "edge", statement: "steps", side: "begin" })] })),
        }] }],
      }]), Array.from({ length: passes }, (_, pass) => ({ type: "taken", address: { path: ["steps", "which"], passes: [pass] }, groups: [1, 2] }))));
      return [1, 2, 5].map((weight) => statements.filter(({ address }) => address.path.includes(`of-${weight}`)).length / passes);
    };
    assert.deepEqual(shares(undefined), [0, 1, 0]);
    const [first, second = NaN, third = NaN] = shares(7);
    assert.equal(first, 0);
    assert.ok(Math.abs(second - 2 / 7) < 4 * Math.sqrt((2 / 7) * (5 / 7) / passes));
    assert.ok(Math.abs(second + third - 1) < 1e-12);
  });

  test("a drawn number follows its law and nothing else", (): void => {
    const passes: number = 4000;
    const drawn = (value: Extract<IAutoMovieStagingNumber, { readonly type: "drawn" }>, count: number, ...beside: readonly IAutoMovieStagingStatement[]): readonly number[] =>
      acceptStaged(readStaged(stageSixLegged([START, ...beside, {
        type: "cycle", id: "steps", from: at("start"), until: { type: "passes", count }, period: { least: 0.5 },
        members: [{ phase: 0, statements: [{
          type: "keys", id: "bends", body: "walker", pace: { type: "keyed" },
          keys: [{ at: { type: "edge", statement: "steps", side: "begin" }, values: [{ of: "upper-0", axis: "turn", value }] }],
        }] }],
      }]))).statements.flatMap(({ statement }) => (statement.type === "keys" ? [statement.keys[0]!.values[0]!.value] : []));
    const law = { type: "drawn", mean: 10, deviation: 0.25, per: "occurrence", seed: 5 } as const;
    // The mean of the normed draw is 0. Its square has this mean, and its fourth power this one.
    for (const [name, second, fourth] of [["even", 1 / 3, 1 / 5], ["normal", 1, 3], ["lognormal", 1, 3]] as const) {
      const normed = drawn({ ...law, law: name }, passes).map((value) => (name === "lognormal" ? Math.log(value / 10) : value - 10) / 0.25);
      assert.equal(normed.length, passes);
      const mean = (values: readonly number[]): number => values.reduce((sum, value) => sum + value, 0) / passes;
      assert.ok(Math.abs(mean(normed)) < 4 * Math.sqrt(second / passes), name);
      assert.ok(Math.abs(mean(normed.map((value) => value * value)) - second) < 4 * Math.sqrt((fourth - second * second) / passes), name);
    }
    const some: readonly number[] = drawn({ ...law, law: "normal" }, 20);
    assert.equal(new Set(some).size, 20);
    assert.deepEqual(drawn({ ...law, law: "normal" }, 20, asks("asks", at("start"))), some);
    assert.deepEqual(drawn({ ...law, law: "normal" }, 30).slice(0, 20), some);
    const near10: readonly number[] = drawn({ ...law, law: "normal", most: 0.1 }, 200);
    assert.ok(near10.every((value) => value >= 10 - 0.1 && value <= 10 + 0.1));
    assert.ok(Math.min(...near10) < 9.95 && Math.max(...near10) > 10.05);
    assert.equal(near10.filter((value) => Math.abs(value - 10) === 0.1).length, 0);
    assert.equal(new Set(drawn({ ...law, law: "even", per: "body" }, 20)).size, 1);
    const { seed, ...unseeded } = law;
    assert.deepEqual(drawn({ ...unseeded, law: "even" }, 2), [10, 10]);
    const manner: IAutoMovieStagingStatement = { type: "manner", id: "how", body: "walker", during: { type: "interval", from: at("start"), to: null }, seed };
    assert.deepEqual(drawn({ ...unseeded, law: "normal" }, 20, manner), some);
  });

  test("an exact bound with the same unkeyed drawn number draws once for both least and most", (): void => {
    const dwell = {
      type: "drawn",
      law: "even",
      mean: 0.5,
      deviation: 0.2,
      per: "occurrence",
      seed: 7,
    } as const;
    // Equal unkeyed drawn bounds (whether shared by reference or cloned) must produce one exact duration
    // rather than two independent draws that can invert least > most.
    const staged = acceptStaged(readStaged(stageSixLegged([
      START,
      { type: "instant", id: "leaves", bounds: [{ after: at("start"), least: dwell, most: { ...dwell } }] },
      {
        type: "cycle",
        id: "exactCycle",
        from: at("start"),
        until: { type: "passes", count: 2 },
        period: { least: dwell, most: { ...dwell } },
        members: [{ phase: 0, statements: [] }],
      },
      {
        type: "instant",
        id: "spread",
        bounds: [{
          after: at("start"),
          least: { ...dwell, mean: 0.2, deviation: 0.05 },
          most: { ...dwell, mean: 0.8, deviation: 0.05 },
        }],
      },
    ])));
    const leaves = staged.statements.find(({ statement }) => statement.id === "leaves")?.statement;
    assert.ok(leaves?.type === "instant");
    const bound = leaves.bounds?.[0];
    assert.ok(bound !== undefined && typeof bound.least === "number" && typeof bound.most === "number");
    assert.equal(bound.least, bound.most);
    assert.ok(bound.least >= 0.3 && bound.least <= 0.7);

    const cycleDurations = staged.durations.filter((d) => d.statement?.path[0] === "exactCycle");
    assert.equal(cycleDurations.length, 2);
    for (const d of cycleDurations) {
      assert.equal(d.least, d.most);
      assert.ok(d.least >= 0.3 && d.least <= 0.7);
    }

    const spread = staged.statements.find(({ statement }) => statement.id === "spread")?.statement;
    assert.ok(spread?.type === "instant");
    const spreadBound = spread.bounds?.[0];
    assert.ok(spreadBound !== undefined && typeof spreadBound.least === "number" && typeof spreadBound.most === "number");
    assert.ok(spreadBound.least < spreadBound.most);
  });

  test("a scattered place stays within its bounds on both sides", (): void => {
    const passes: number = 4000;
    const { statements } = acceptStaged(readStaged(stageSixLegged([START, {
      type: "cycle", id: "steps", from: at("start"), until: { type: "passes", count: passes }, period: { prefers: 1 },
      members: [{ phase: 0, statements: [{
        type: "goal", id: "reaches", when: { type: "moment", at: { type: "edge", statement: "steps", side: "begin" } },
        aim: {
          type: "frame", frame: { type: "body", body: "walker", frame: "tip-0" },
          in: {
            type: "offset", from: { type: "world" }, by: { position: { x: 1, y: 0, z: 2 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
            scatter: { seed: 3, distance: { x: 0.1, y: 0, z: 0.4 }, angle: { x: 0, y: 30, z: 0 } },
          },
        },
      }] }],
    }])));
    const drawn: readonly (readonly number[])[] = statements.flatMap(({ frames }) => frames.flatMap((frame) => {
      if (frame.type !== "fixed" || frame.body >= 0) return [];
      const { position, rotation } = frame.transform;
      assert.equal(position.y, 0);
      return [[(position.x - 1) / 0.1, (position.z - 2) / 0.4, (2 * Math.atan2(rotation.y, rotation.w)) / (Math.PI / 6)]];
    }));
    assert.equal(drawn.length, passes);
    for (const axis of [0, 1, 2]) {
      const values: readonly number[] = drawn.map((one) => one[axis]!);
      assert.ok(values.every((value) => Math.abs(value) <= 1 + 1e-9));
      assert.ok(Math.abs(values.reduce((sum, value) => sum + value, 0) / passes) < 4 * Math.sqrt(1 / 3 / passes));
      assert.ok(Math.abs(values.reduce((sum, value) => sum + value * value, 0) / passes - 1 / 3) < 4 * Math.sqrt((1 / 5 - 1 / 9) / passes));
    }
  });

  test("a manner moves an instant once and no moment that is stated or awaited", (): void => {
    const late: IAutoMovieStagingStatement = { type: "manner", id: "late", body: "walker", during: { type: "interval", from: at("start"), to: null }, shift: { time: 0.1 } };
    const reach = (id: string, moment: IAutoMovieInstantReference): IAutoMovieStagingStatement => ({
      type: "goal", id, when: { type: "moment", at: moment }, aim: { type: "frame", frame: { type: "body", body: "walker", frame: "tip-0" }, in: { type: "world" } },
    });
    const touch: IAutoMovieStagingStatement = { type: "instant", id: "touch", bounds: [{ after: at("start"), least: 1 }] };
    const { moments, statements }: IAutoMovieResolvedStaging = acceptStaged(readStaged(stageSixLegged([START, late, touch, reach("one", at("touch")), reach("two", at("touch")), reach("then", at("touch", 0.2))])));
    const shifted: number = statements.find(({ address }) => address.path[0] === "touch")!.from;
    assert.deepEqual(moments.flatMap(({ shift }, moment) => (shift === 0 ? [] : [[moment, shift]])), [[shifted, 0.1]]);

    const stated = readStaged(stageSixLegged([START, late, reach("one", at("start", 1))]));
    assert.ok(acceptStaged(stated).moments.every(({ shift }) => shift === 0));
    assert.deepEqual(stated.warnings?.map(({ kind }) => kind), ["conflict"]);
    assert.deepEqual(refuseStaged(readStaged(stageSixLegged([START, late, { type: "instant", id: "falls", at: { type: "event", that: stands } }, reach("one", at("falls"))]))).map(({ kind }) => kind), ["unsupported"]);
  });

  test("a place on a round solid lies on the solid", (): void => {
    const still: IAutoMovieRigidTransform = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
    const common = { id: "round", material: "stuff", transform: still };
    const top = (y: number): IAutoMovieRigidTransform => ({ ...still, position: { x: 0, y, z: 0 } });
    const place = (solids: readonly IAutoMovieRigSolid[], frame: IAutoMovieRigidTransform, surface: IAutoMovieRigSurface, along: number, across: number): ReturnType<typeof readStaged> => {
      const six: IAutoMovieStaging = stageSixLegged([START, {
        type: "goal", id: "there", when: { type: "moment", at: at("start") },
        aim: { type: "frame", in: { type: "world" }, frame: { type: "body", body: "piece", frame: "on-it", at: { along, across } } },
      }]);
      const rig: IAutoMovieRig = {
        type: "rig", id: "piece", materials: [{ id: "stuff" }], links: [{ id: "link", mass: null, solids }],
        sites: [{ id: "on-it", on: { type: "link", id: "link", frame }, surface }],
      };
      return readStaged({ ...six, bodies: [...six.bodies, { id: "piece", rig, start: { in: { type: "world" }, place: still } }] });
    };
    const found = (answer: ReturnType<typeof readStaged>): readonly number[] => {
      const frame = acceptStaged(answer).statements.at(-1)?.frames.find((one) => one.type === "fixed" && one.body >= 0);
      assert.ok(frame?.type === "fixed");
      return [frame.transform.position.x, frame.transform.position.y, frame.transform.position.z];
    };
    const kind = (answer: ReturnType<typeof readStaged>): string | undefined => refuseStaged(answer)[0]?.kind;
    const onSolid: IAutoMovieRigSurface = { type: "solid", solid: "round" };

    const ball: readonly IAutoMovieRigSolid[] = [{ ...common, kind: "sphere", radius: 0.3 }];
    near(found(place(ball, top(0.3), onSolid, 0.15 * Math.PI, 0)), [0.3, 0, 0], 1e-4);
    near(found(place(ball, top(0.3), onSolid, 0, 0.15 * Math.PI)), [0, 0, 0.3], 1e-4);
    // A third of a quarter one way, and then the rest of the way to the side.
    near(found(place(ball, top(0.3), onSolid, 0.05 * Math.PI, 0.15 * Math.PI)), [0, 0, 0.3], 1e-4);
    assert.equal(kind(place(ball, { ...top(0.3), rotation: { x: 0, y: 0, z: 0.6, w: 0.8 } }, onSolid, 0.1, 0)), "unsupported");

    // The normal of this site leads along the first axis of the link, and its own first axis down.
    const side: IAutoMovieRigidTransform = { position: { x: 0.2, y: 0.1, z: 0 }, rotation: { x: 0, y: 0, z: -Math.SQRT1_2, w: Math.SQRT1_2 } };
    for (const round of ["cylinder", "capsule"] as const) {
      const solids: readonly IAutoMovieRigSolid[] = [{ ...common, kind: round, radius: 0.2, halfLength: 0.5 }];
      near(found(place(solids, side, onSolid, 0.3, 0.1 * Math.PI)), [0, -0.2, 0.2], 1e-4);
      for (const beyond of [0.61, -0.41]) assert.equal(kind(place(solids, side, onSolid, beyond, 0)), "range");
      assert.equal(kind(place(solids, top(round === "cylinder" ? 0.5 : 0.7), onSolid, 0.21, 0)), round === "cylinder" ? "range" : "unsupported");
    }
    near(found(place([{ ...common, kind: "cylinder", radius: 0.2, halfLength: 0.5 }], top(0.5), onSolid, 0.1, 0.1)), [0.1, 0.5, 0.1], 1e-4);

    const bent: IAutoMovieRigSurface = { type: "line", points: [{ x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }, { x: 1, y: 0, z: 1 }], closed: false, radius: 0.01 };
    near(found(place([], still, bent, 1.5, 0)), [1, 0, 0.5], 1e-4);
  });

  test("two dots and a slash leave a scope before a name is looked up", (): void => {
    const mark: IAutoMovieStagingStatement = { type: "instant", id: "mark", bounds: [{ after: at("start"), least: 1 }] };
    const group = (name: string): IAutoMovieStaging => stageSixLegged([START, mark, { type: "group", id: "one", statements: [mark, asks("inner", at(name))] }]);
    const from = (name: string): string | undefined => {
      const { statements } = acceptStaged(readStaged(group(name)));
      const inner: number | undefined = statements.find(({ address }) => address.path.at(-1) === "inner")?.from;
      return statements.find((one) => one.statement.type === "instant" && one.from === inner)?.address.path.join("/");
    };
    assert.equal(from("mark"), "one/mark");
    assert.equal(from("../mark"), "mark");
    assert.equal(from("../one/mark"), "one/mark");
    assert.equal(refuseStaged(readStaged(group("../../mark")))[0]?.kind, "reference");
  });

  test("a loose part is named, cut and formed", (): void => {
    const change = (...statements: readonly IAutoMovieStagingStatement[]): ReturnType<typeof readStaged> => readStaged(stageCord([START, ...statements]));
    const during = { type: "interval", from: at("start"), to: null } as const;
    const cut: IAutoMovieStagingStatement = { type: "cut", id: "cuts", during, body: "line", loose: "cord", along: { type: "line", places: [{ x: 1, y: 0, z: 0 }, { x: 1, y: 1, z: 0 }] } };
    const shape: IAutoMovieStagingStatement = { type: "shape", id: "forms", during, body: "line", loose: "cord", rest: Float64Array.of(0, 0, 0, 0, 1, 0, 0, 2, 0) };
    const far: IAutoMovieStagingStatement = {
      type: "condition", id: "far", when: { type: "moment", at: at("start") },
      that: { type: "within", measure: { type: "distance", from: { type: "world" }, to: { type: "body", body: "line", frame: "end" } }, within: { most: 9 } },
    };
    const { statements } = acceptStaged(change(cut, shape, far));
    assert.deepEqual(statements.at(-1)?.frames.map(({ type }) => type), ["fixed", "loose"]);
    assert.deepEqual(refuseStaged(change({ ...cut, loose: "end" }, { ...cut, id: "short", along: { type: "line", places: [{ x: 1, y: 0, z: 0 }] } }, { ...shape, rest: Float64Array.of(0, 0, 0) }))
      .map(({ kind, segments }) => [kind, segments.slice(2).join(".")]), [["reference", "loose"], ["missing", "along.places"], ["range", "rest"]]);
  });

  test("carried and aligned frames mirror with their local reflection state and resolve their subframes", (): void => {
    const still = { x: 0, y: 0, z: 0, w: 1 } as const;
    const world: IAutoMovieFrameReference = { type: "world" };
    const pelvis: IAutoMovieFrameReference = { type: "body", body: "person", frame: "pelvis" };
    const sole: IAutoMovieFrameReference = { type: "body", body: "person", frame: "left-sole" };
    const shift: IAutoMovieRigidTransform = { position: { x: 0.3, y: 0, z: 0.2 }, rotation: still };
    const cases: readonly (readonly [id: string, frame: IAutoMovieFrameReference, mirroredX: number])[] = [
      ["body-world", { type: "offset", from: { type: "carried", frame: sole, from: world, to: world }, by: shift }, -0.3],
      ["body-body", { type: "offset", from: { type: "carried", frame: sole, from: pelvis, to: pelvis }, by: shift }, -0.3],
      ["world-body", { type: "offset", from: { type: "carried", frame: world, from: pelvis, to: pelvis }, by: shift }, 0.3],
      ["aligned-body", { type: "offset", from: { type: "aligned", place: world, attitude: sole }, by: shift }, -0.3],
      ["aligned-world", { type: "offset", from: { type: "aligned", place: sole, attitude: world }, by: shift }, 0.3],
    ];
    const aimedCarried: IAutoMovieFrameReference = {
      type: "aimed",
      from: { type: "carried", frame: sole, from: world, to: world },
      toward: world,
      axis: { x: 1, y: 0, z: 0 },
    };
    const goals: readonly IAutoMovieStagingStatement[] = [
      ...cases.map(([id, frame]): IAutoMovieStagingStatement => ({
        type: "goal", id, when: { type: "moment", at: at("start") },
        aim: { type: "frame", frame: sole, in: frame },
      })),
      { type: "goal", id: "aimed-carried", when: { type: "moment", at: at("start") }, aim: { type: "frame", frame: sole, in: aimedCarried } },
    ];
    const through = (count: number): IAutoMovieResolvedStaging => acceptStaged(readStaged({
      ...PERSON_LIFTS_STAGING,
      end: at("start", 1),
      statements: [START, {
        type: "cycle", id: "once", from: at("start"), until: { type: "passes", count: 1 }, period: { prefers: 1 },
        members: [{ phase: 0, symmetries: Array.from({ length: count }, () => ({ body: "person", symmetry: "other-side" })), statements: goals }],
      }],
    }));
    const [none, once, twice] = [through(0), through(1), through(2)];
    const targetOf = (staging: IAutoMovieResolvedStaging, id: string): IAutoMovieResolvedFrame =>
      staging.statements.find((one) => one.address.path.at(-1) === id)!.frames[0]!;

    for (const [id, , mirroredX] of cases) {
      const mirrored = targetOf(once, id);
      assert.ok(mirrored.type === "derived" && mirrored.rule.type === "offset", id);
      near([mirrored.rule.by.position.x, mirrored.rule.by.position.y, mirrored.rule.by.position.z], [mirroredX, 0, 0.2], 1e-6);
      const original = targetOf(none, id);
      const back = targetOf(twice, id);
      assert.ok(original.type === "derived" && original.rule.type === "offset" && back.type === "derived" && back.rule.type === "offset");
      near([back.rule.by.position.x, back.rule.by.position.y, back.rule.by.position.z], [original.rule.by.position.x, original.rule.by.position.y, original.rule.by.position.z], 1e-6);
    }
    const aimedOnce = targetOf(once, "aimed-carried");
    assert.ok(aimedOnce.type === "derived" && aimedOnce.rule.type === "aimed");
    near([aimedOnce.rule.axis.x, aimedOnce.rule.axis.y, aimedOnce.rule.axis.z], [-1, 0, 0], 1e-6);

    const carriedFrame = targetOf(none, "body-body");
    assert.ok(carriedFrame.type === "derived" && carriedFrame.of[0]?.type === "derived" && carriedFrame.of[0].rule.type === "carried");
    const carried = carriedFrame.of[0];
    assert.equal(carried.of.length, 3);
    assert.deepEqual(frameBodyIds({ type: "carried", frame: sole, from: { type: "body", body: "box" }, to: pelvis }), ["person", "box", "person"]);
    assert.deepEqual(frameBodyIds({ type: "aligned", place: sole, attitude: { type: "body", body: "box" } }), ["person", "box"]);

    const delayed: IAutoMovieResolvedFrame = { type: "derived", rule: { type: "delayed", frame: sole, seconds: 0.2 }, of: [carried.of[0]!], bodies: new Int32Array(), statements: new Int32Array(), moment: -1 };
    assert.equal(trailsFrame({ ...carried, of: [delayed, delayed, delayed] }), true);
    assert.equal(trailsFrame({ ...carried, of: [delayed, carried.of[1]!, delayed] }), false);
    const alignedFrame = targetOf(none, "aligned-body");
    assert.ok(alignedFrame.type === "derived" && alignedFrame.of[0]?.type === "derived" && alignedFrame.of[0].rule.type === "aligned");
    const aligned = alignedFrame.of[0];
    assert.equal(aligned.of.length, 2);
    assert.equal(trailsFrame({ ...aligned, of: [delayed, delayed] }), true);
    assert.equal(trailsFrame({ ...aligned, of: [aligned.of[0]!, delayed] }), false);

    const source = { ends: [] as { readonly body: number; readonly link: number; readonly target: boolean }[], unknowns: [] as number[], world: false };
    addFrameEnds(none, { loose: new Set(), masses: new Set() }, source, carried);
    assert.equal(source.ends.length, 3);
    const alignedSource = { ends: [] as { readonly body: number; readonly link: number; readonly target: boolean }[], unknowns: [] as number[], world: false };
    addFrameEnds(none, { loose: new Set(), masses: new Set() }, alignedSource, aligned);
    assert.equal(alignedSource.world, true);
    assert.equal(alignedSource.ends.length, 1);

    const missing = readStaged({
      ...PERSON_LIFTS_STAGING,
      end: at("start", 1),
      statements: [START, {
        type: "goal", id: "bad", when: { type: "moment", at: at("start") },
        aim: { type: "frame", frame: sole, in: { type: "carried", frame: sole, from: { type: "body", body: "nobody" }, to: world } },
      }],
    });
    assert.deepEqual(refuseStaged(missing).map(({ kind }) => kind), ["reference"]);
  });

  test("an environment state set resolves its instant, shifts with it, and rejects empty targets", (): void => {
    const build = (cueSecond: number): IAutoMovieStaging => stageSixLegged([
      START,
      { type: "instant", id: "cue", at: { type: "second", second: cueSecond } },
      { type: "set", id: "switch", occurrence: ["room", "table"], axis: "layout", to: "cleared", at: at("cue") },
    ]);
    const solveAt = (cueSecond: number): { readonly from: number; readonly to: number; readonly second: number } => {
      const resolved = acceptStaged(readStaged(build(cueSecond)));
      const found = resolved.statements.find(({ statement }) => statement.type === "set")!;
      assert.ok(found !== undefined);
      assert.equal(found.from, found.to);
      assert.equal(found.bodies.length, 0);
      const schedule = acceptStaged(AutoMovieKinematicsMomentTimes.solve({
        moments: resolved.moments,
        durations: resolved.durations,
        tolerance: resolved.staging.tolerance.time,
        events: [],
        wanted: [],
        cuts: [],
      }));
      return { from: found.from, to: found.to, second: schedule.seconds[found.from]! };
    };
    const first = solveAt(0.6);
    const shifted = solveAt(1.0);
    assert.equal(first.second, 0.6);
    assert.equal(shifted.second, 1.0);
    assert.ok(Math.abs((shifted.second - first.second) - 0.4) < 1e-12);

    const invalid = readStaged(stageSixLegged([
      START,
      { type: "set", id: "emptyAxis", occurrence: ["room"], axis: "", to: "cleared", at: at("start") },
      { type: "set", id: "emptyTo", occurrence: ["room"], axis: "layout", to: "", at: at("start") },
      { type: "set", id: "emptyPath", occurrence: [""], axis: "layout", to: "cleared", at: at("start") },
    ]));
    assert.deepEqual(
      refuseStaged(invalid).map(({ kind, segments }) => [kind, segments.slice(2).join(".")]),
      [["missing", "axis"], ["missing", "to"], ["missing", "occurrence"]],
    );
  });
});

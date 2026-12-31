import { AutoMovieGeometryQuaternion, AutoMovieGeometryRandom, AutoMovieGeometryRigidTransform, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieFrameReference,
  IAutoMovieRandom,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedReads,
  IAutoMovieResolvedStaging,
  IAutoMovieRig,
  IAutoMovieRigidTransform,
  IAutoMovieStaging,
  IAutoMovieStagingGoal,
  IAutoMovieStagingStatement,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { EXCAVATOR_DIGS_STAGING } from "../internal/test/EXCAVATOR_DIGS_STAGING";
import { HORSE_TROTS_STAGING } from "../internal/test/HORSE_TROTS_STAGING";
import { PERSON_LIFTS_STAGING } from "../internal/test/PERSON_LIFTS_STAGING";
import { acceptStaged } from "../internal/test/acceptStaged";
import { drawRig } from "../internal/test/drawRig";
import { measureApart } from "../internal/test/measureApart";
import { placeFrame } from "../internal/test/placeFrame";
import { readStaged } from "../internal/test/readStaged";
import { relateBodies } from "../internal/test/relateBodies";
import { AutoMovieKinematicsStatementReads } from "./AutoMovieKinematicsStatementReads";

describe("What a statement reads", (): void => {
  const find = (declared: IAutoMovieStaging): readonly [staging: IAutoMovieResolvedStaging, found: IAutoMovieResolvedReads] => {
    const staging: IAutoMovieResolvedStaging = acceptStaged(readStaged(declared));
    return [staging, acceptStaged(AutoMovieKinematicsStatementReads.find({ staging }))];
  };
  const reads = (declared: IAutoMovieStaging, id: string): IAutoMovieResolvedReads.IStatement => {
    const [staging, found] = find(declared);
    const read = found.statements[staging.statements.findIndex((one) => one.address.path.at(-1) === id)];
    assert.ok(read);
    return read;
  };
  /** What a wish for the end of the free chain reads, by default at a place on the other body. */
  const goal = (change: { readonly in?: IAutoMovieFrameReference } & Pick<IAutoMovieStagingGoal, "by" | "roots">): IAutoMovieResolvedReads.IStatement => {
    const { in: target = { type: "body", body: "crate", frame: "handle" }, ...rest } = change;
    return reads({
      ...PERSON_LIFTS_STAGING,
      statements: [...PERSON_LIFTS_STAGING.statements, {
        type: "goal", id: "reaches", when: { type: "moment", at: { type: "instant", id: "start" } }, ...rest,
        aim: { type: "frame", in: target, frame: { type: "body", body: "person", frame: "palm" }, hold: {} },
      }],
    }, "reaches");
  };

  test("a contact reads the chain above it and the root", (): void => {
    const [, person] = reads(PERSON_LIFTS_STAGING, "left-stands").unknowns;
    assert.equal(person?.root, true);
    assert.equal(person?.coordinates.length, 7);
    const horse = reads(HORSE_TROTS_STAGING, "hind-left-bears").unknowns.find((one) => one.body === 1);
    assert.equal(horse?.coordinates.length, 3);
    const other = reads(HORSE_TROTS_STAGING, "fore-left-bears").unknowns.find((one) => one.body === 1);
    assert.equal(other?.coordinates.length, 7);
  });

  test("two frames of one body leave out what carries both", (): void => {
    const found = reads(EXCAVATOR_DIGS_STAGING, "draws").unknowns;
    assert.equal(found.length, 1);
    assert.equal(found[0]?.root, false);
    assert.equal(found[0]?.coordinates.length, 3);
  });

  test("a solid meeting moves the joints that carry what it names, and all of them where it names none", (): void => {
    const during = { type: "interval" as const, from: { type: "instant" as const, id: "start" }, to: null };
    const moves = (type: "pass" | "solid", part: string | null): readonly (readonly number[])[] => reads({
      ...EXCAVATOR_DIGS_STAGING,
      statements: [...EXCAVATOR_DIGS_STAGING.statements, {
        type: "meeting", id: "strikes", during, law: { type }, a: { bodies: ["ground"] },
        b: { bodies: ["excavator"], ...(part === null ? {} : { only: [{ body: "excavator", part }] }) },
      }],
    }, "strikes").may.filter(({ body }) => body === 1).map(({ coordinates }) => Array.from(coordinates));
    // The slew and the boom carry the boom. The stick and the bucket hang on it and cannot bring it anywhere.
    assert.deepEqual(moves("solid", "boom"), [[0, 1]]);
    assert.deepEqual(moves("solid", null), [[0, 1, 2, 3]]);
    assert.deepEqual(moves("pass", null), []);
  });

  test("a common centre of mass reads every coordinate of every body", (): void => {
    const found = reads(PERSON_LIFTS_STAGING, "stands").unknowns;
    assert.deepEqual(found.map((one) => [one.body, one.root, one.coordinates.length]), [[1, true, 18], [2, true, 0]]);
  });

  test("a direction kept from a moment is a value of that moment", (): void => {
    const { values } = reads(PERSON_LIFTS_STAGING, "holds");
    assert.deepEqual(values.map((value) => value.of), [{ type: "direction", direction: "turnY" }]);
  });

  test("a target on another body is read and does not move for the wish", (): void => {
    const declared: IAutoMovieStaging = {
      ...PERSON_LIFTS_STAGING,
      statements: [...PERSON_LIFTS_STAGING.statements, {
        type: "goal", id: "reaches", when: { type: "moment", at: { type: "instant", id: "start" } },
        aim: { type: "frame", in: { type: "body", body: "crate", frame: "handle" }, frame: { type: "body", body: "person", frame: "palm" }, hold: {} },
      }],
    };
    const { ends, unknowns, may } = reads(declared, "reaches");
    assert.deepEqual(ends.map((one) => [one.body, one.target]).sort(), [[1, false], [2, true]]);
    assert.ok(unknowns.some((one) => one.body === 2 && one.root));
    assert.deepEqual(may.map((one) => one.body), [1]);
  });

  test("what leads with a delay is read by a relation and does not move for it", (): void => {
    const [palm, handle]: readonly IAutoMovieFrameReference[] = [
      { type: "body", body: "person", frame: "palm" }, { type: "body", body: "crate", frame: "handle" },
    ];
    const relate = (a: IAutoMovieFrameReference, b: IAutoMovieFrameReference): IAutoMovieResolvedReads.IStatement => reads({
      ...PERSON_LIFTS_STAGING,
      statements: [...PERSON_LIFTS_STAGING.statements, {
        type: "relation", id: "follows", a, b, meet: "frames",
        during: { type: "interval", from: { type: "instant", id: "start" }, to: null }, hold: { y: { type: "open" } },
      }],
    }, "follows");
    const late = (frame: IAutoMovieFrameReference, seconds: number): IAutoMovieFrameReference => ({ type: "delayed", frame, seconds });
    // Body 1 is the person and body 2 the crate.
    for (const [read, led] of [[relate(late(palm!, 0.4), handle!), 2], [relate(palm!, late(handle!, 0.4)), 1]] as const) {
      assert.deepEqual(Array.from(read.changes), [led]);
      assert.deepEqual(read.ends.map(({ body, target }) => [body, target]).sort(), [[led, false], [3 - led, true]].sort());
      assert.equal(read.world, true);
    }
    // Without a delay it is the frame itself.
    assert.deepEqual(relate(late(palm!, 0), handle!), relate(palm!, handle!));
  });

  test("a statement changes what it moves, states or pushes, and nothing that it only reads", (): void => {
    const { location } = PERSON_LIFTS_STAGING;
    const start = { type: "instant" as const, id: "start" };
    const whole = { type: "interval" as const, from: start, to: { ...start, offset: 0.1 } };
    const palm: IAutoMovieFrameReference = { type: "body", body: "person", frame: "palm" };
    const handle: IAutoMovieFrameReference = { type: "body", body: "crate", frame: "handle" };
    const changes = (statement: IAutoMovieStagingStatement): readonly number[] =>
      Array.from(reads({ ...PERSON_LIFTS_STAGING, statements: [...PERSON_LIFTS_STAGING.statements, statement] }, "asked").changes);
    const node = { id: "asked", location };
    // Body 1 is the person and body 2 the crate.
    assert.deepEqual(Array.from(goal({}).changes), [1]);
    assert.deepEqual(changes({
      ...node, type: "influence", when: whole, law: { type: "force", at: handle, in: palm, force: { x: 0, y: 1, z: 0 } },
    }), [2]);
    assert.deepEqual(changes({
      ...node, type: "addition", during: whole, ramp: 0, on: [{ type: "frame", frame: palm, in: handle, move: { x: 0, y: 1, z: 0 } }],
      law: { type: "noise", seed: 1, frequency: 2, parts: 1 },
    }), [1]);
    assert.deepEqual(changes({
      ...node, type: "condition", when: whole,
      that: { type: "within", measure: { type: "distance", from: palm, to: handle }, within: { least: 0 }, tolerance: 0.01 },
    }), []);
    assert.deepEqual(changes({ ...node, type: "manner", body: "person", during: whole }), [1]);
  });

  test("what is not read changes nothing between two frames, and what is read does", (): void => {
    let drawn: number = 0;
    const random: IAutoMovieRandom = AutoMovieGeometryRandom.createRandom(AutoMovieGeometryRandom.deriveSeed("reads"));
    const float = (least: number, most: number): number => least + (most - least) * random.float(drawn++);
    const vector = (size: number): IAutoMovieVector3 => ({ x: float(-size, size), y: float(-size, size), z: float(-size, size) });
    const place = (): IAutoMovieRigidTransform => ({ position: vector(1), rotation: AutoMovieGeometryQuaternion.fromAxisAngleVector(vector(2)) });
    const index = (count: number): number => Math.floor(float(0, count));
    /** A random tree of joints with one to three freedoms, of which some have only one value. */
    const rig = (id: string, count: number): IAutoMovieRig => ({
      type: "rig", id,
      links: Array.from({ length: count }, (_, link) => ({ id: `l${link}`, mass: null, solids: [] })),
      joints: Array.from({ length: count - 1 }, (_, link) => ({
        id: `j${link + 1}`, parent: `l${index(link + 1)}`, child: `l${link + 1}`, frame: place(),
        motion: {
          type: "axes" as const,
          axes: Array.from({ length: 1 + index(3) }, (_one, axis) => ({
            id: `a${axis}`, motion: float(0, 1) < 0.5 ? "turn" as const : "slide" as const, direction: AutoMovieGeometryVector3.normalize(vector(1)), rest: 0,
            range: float(0, 1) < 0.1 ? { least: 0, most: 0 } : { least: -1, most: 1 },
          })),
        },
      })),
    });
    let reads: number = 0;
    for (let round: number = 0; round < 200; ++round) {
      const fixed = (body: number, count: number): IAutoMovieResolvedFrame => ({ type: "fixed", body, link: index(count), site: -1, transform: place() });
      const counts: readonly number[] = [1 + index(30), 1 + index(30)];
      const world: IAutoMovieResolvedFrame = { type: "fixed", body: -1, link: -1, site: -1, transform: place() };
      const other: number = round % 3;
      const frames = [other === 2 ? world : fixed(other, counts[other]!), fixed(0, counts[0]!)] as const;
      const { staging } = relateBodies({
        bodies: counts.map((count, body) => ({ rig: rig(`b${body}`, count) })), relations: [{ id: "meets", a: frames[0], b: frames[1] }], end: 1,
      });
      const { unknowns } = acceptStaged(AutoMovieKinematicsStatementReads.find({ staging })).statements[0]!;
      const between = (roots: readonly IAutoMovieRigidTransform[], values: readonly Float64Array[]): IAutoMovieRigidTransform => {
        const [first, second] = frames.map((frame) => placeFrame(staging, roots, values, frame));
        return AutoMovieGeometryRigidTransform.prepareRelative(first!)(second!);
      };
      const effects: Map<string, number> = new Map();
      for (let pose: number = 0; pose < 3; ++pose) {
        const roots = [place(), place()];
        const values = staging.bodies.map((body) => Float64Array.from(body.rig.coordinates, ({ least, most }) => (least === most ? least : float(-1, 1))));
        const before: IAutoMovieRigidTransform = between(roots, values);
        staging.bodies.forEach((body, number) => {
          const note = (name: string, after: IAutoMovieRigidTransform): void => void effects.set(`${number} ${name}`, Math.max(effects.get(`${number} ${name}`) ?? 0, measureApart(before, after)));
          note("root", between(roots.map((root, one) => (one === number ? place() : root)), values));
          body.rig.coordinates.forEach(({ least, most }, coordinate) => {
            if (least === most) return;
            note(`${coordinate}`, between(roots, values.map((own, one) => (one === number ? own.map((value, at) => (at === coordinate ? float(-1, 1) : value)) : own))));
          });
        });
      }
      const read: ReadonlySet<string> = new Set(unknowns.flatMap(({ body, root, coordinates }) => [...(root ? [`${body} root`] : []), ...Array.from(coordinates, (one) => `${body} ${one}`)]));
      reads += read.size;
      for (const name of read) assert.ok(effects.has(name), name);
      for (const [name, effect] of effects) assert.ok(read.has(name) ? effect > 1e-6 : effect < 1e-11, `${round}: ${name} changes by ${effect}`);
    }
    assert.ok(reads > 1000);
  });

  test("the way between two parts of one body has no root, and both may give way for it", (): void => {
    const sole = { type: "body" as const, body: "person", frame: "left-sole" };
    const { unknowns, may } = goal({ in: sole });
    assert.deepEqual(unknowns.map(({ body, root, coordinates }) => [body, root, coordinates.length]), [[1, false, 11]]);
    assert.deepEqual(may, unknowns);
  });

  test("a wish moves only what its author names", (): void => {
    const by = [{ body: "person", of: "forearm", axis: "bend" }];
    assert.deepEqual(goal({ by }).may.map(({ body, root, coordinates }) => [body, root, coordinates.length]), [[1, true, 1]]);
    assert.deepEqual(goal({ by, roots: [] }).may.map(({ body, root, coordinates }) => [body, root, coordinates.length]), [[1, false, 1]]);
    assert.deepEqual(goal({ roots: [] }).may.map(({ body, root, coordinates }) => [body, root, coordinates.length]), [[1, false, 4]]);
  });

  test("a target in the base of another body waits for nobody", (): void => {
    const { unknowns, world } = goal({ in: { type: "base", frame: { type: "body", body: "crate", frame: "handle" } } });
    assert.deepEqual(unknowns.map(({ body }) => body), [1]);
    assert.ok(world);
  });

  test("an addition on a frame moves that frame and neither the axes nor what scales it, and one on a coordinate moves nothing", (): void => {
    const start = { type: "instant" as const, id: "start" };
    const [palm, sole, handle] = [["person", "palm"], ["person", "left-sole"], ["crate", "handle"]].map(([body, frame]): IAutoMovieFrameReference =>
      ({ type: "body", body: body!, frame: frame! })) as [IAutoMovieFrameReference, IAutoMovieFrameReference, IAutoMovieFrameReference];
    const added = (change: Partial<Extract<IAutoMovieStagingStatement, { readonly type: "addition" }>>) => reads({
      ...PERSON_LIFTS_STAGING,
      statements: [...PERSON_LIFTS_STAGING.statements, {
        type: "addition", id: "shakes", ramp: 0,
        during: { type: "interval", from: start, to: { ...start, offset: 0.1 } }, on: [{ type: "frame", frame: palm, in: handle, move: { x: 0, y: 1, z: 0 } }],
        law: { type: "noise", seed: 1, frequency: 2, parts: 1 }, ...change,
      }],
    }, "shakes");
    const follows = { measure: { type: "distance" as const, from: sole, to: handle }, factors: [{ at: 0, factor: 1 }] };
    assert.deepEqual(added({}).may, goal({}).may);
    assert.deepEqual(added({ follows }).may, goal({}).may);
    assert.deepEqual(added({ on: [{ type: "frame", frame: palm, in: sole, move: { x: 0, y: 1, z: 0 } }] }).may, goal({ in: sole }).may);
    assert.deepEqual(added({ on: [{ type: "coordinate", coordinate: { body: "person", of: "forearm", axis: "bend" }, factor: 1 }], follows }).may, []);
  });

  test("the side that does not lead goes to the other one", (): void => {
    const led = (lead: number | undefined): readonly number[] => reads({
      ...PERSON_LIFTS_STAGING,
      statements: PERSON_LIFTS_STAGING.statements.map((statement): IAutoMovieStagingStatement =>
        (statement.id === "holds" && statement.type === "relation" ? { ...statement, ...(lead === undefined ? {} : { lead }) } : statement)),
    }, "holds").may.map(({ body }) => body);
    assert.deepEqual([led(undefined), led(0), led(1), led(0.5)], [[1, 2], [1], [2], [1, 2]]);
  });

  test("a led fixed body with fewer degrees of freedom than held directions keeps both sides open", (): void => {
    const slider: IAutoMovieRig = drawRig([-1, 0]);
    const arm: IAutoMovieRig = drawRig([-1, 0, 1]);
    const site = (body: number, link: number) => ({
      type: "fixed" as const,
      body,
      link,
      site: -1,
      transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    });
    const { staging } = relateBodies({
      bodies: [
        { id: "arm", rig: arm, fixed: true },
        { id: "bow", rig: slider, fixed: true },
      ],
      end: 1,
      relations: [{
        id: "draws",
        a: site(0, 2),
        b: site(1, 1),
        meet: "frames",
        lead: 1,
      }],
    });
    const [read] = acceptStaged(AutoMovieKinematicsStatementReads.find({ staging })).statements;
    assert.deepEqual(read?.may.map(({ body }) => body), [0, 1]);
  });

  test("an aimed angle goal reads its toward target without letting the target move for it", (): void => {
    const start = { type: "instant" as const, id: "start" };
    const palm: IAutoMovieFrameReference = { type: "body", body: "person", frame: "palm" };
    const handle: IAutoMovieFrameReference = { type: "body", body: "crate", frame: "handle" };
    const aim = reads({
      ...PERSON_LIFTS_STAGING,
      statements: [
        ...PERSON_LIFTS_STAGING.statements,
        {
          type: "goal", id: "looks", when: { type: "moment", at: start },
          aim: {
            type: "measure",
            within: { least: 0, most: 2 },
            measure: {
              type: "angle",
              a: palm,
              axisA: { x: 0, y: 1, z: 0 },
              b: { type: "aimed", from: palm, axis: { x: 0, y: 1, z: 0 }, toward: handle },
              axisB: { x: 0, y: 1, z: 0 },
            },
          },
        },
      ],
    }, "looks");
    assert.deepEqual(aim.unknowns.map(({ body }) => body), [1, 2]);
    assert.deepEqual(aim.may.map(({ body }) => body), [1]);
  });

  test("a link without a mass moves no centre of mass", (): void => {
    const drawn: IAutoMovieRig = drawRig([-1, 0, 1, 2]);
    const rig: IAutoMovieRig = {
      ...drawn,
      links: drawn.links.map((link, number) => ({
        ...link, mass: { mass: number === 3 ? 0 : 1, centre: { x: 0, y: 0, z: 0 }, moments: number === 3 ? { x: 0, y: 0, z: 0 } : { x: 1, y: 1, z: 1 }, products: { x: 0, y: 0, z: 0 } },
      })),
    };
    const { staging } = relateBodies({
      bodies: [{ rig }], end: 1, relations: [{
        id: "balances", a: { type: "fixed", body: -1, link: -1, site: -1, transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
        b: { type: "derived", rule: { type: "mass", bodies: ["drawn"] }, of: [], bodies: Int32Array.of(0), statements: new Int32Array(0), moment: -1 },
      }],
    });
    const [read] = acceptStaged(AutoMovieKinematicsStatementReads.find({ staging })).statements;
    assert.deepEqual(read?.unknowns.map(({ root, coordinates }) => [root, ...coordinates]), [[true, 0, 1]]);
    assert.deepEqual([...read?.masses ?? []], [0]);
  });

  test("both directions say the same", (): void => {
    for (const declared of [PERSON_LIFTS_STAGING, HORSE_TROTS_STAGING, EXCAVATOR_DIGS_STAGING]) {
      const [staging, found] = find(declared);
      staging.bodies.forEach((body, number) => body.rig.coordinates.forEach((_, coordinate) => {
        const expected = found.statements.flatMap((one, statement) =>
          (one.unknowns.some((unknown) => unknown.body === number && unknown.coordinates.includes(coordinate)) ? [statement] : []));
        assert.deepEqual([...(found.bodies[number]?.coordinates[coordinate] ?? [])], expected);
      }));
    }
  });

  test("scales linearly in statement count for N=8 and 2N=16 and keeps edit/restore parity", (): void => {
    const measureCount = (count: number) => {
      const rig: IAutoMovieRig = drawRig([-1, 0, 1]);
      const site = (link: number) => ({
        type: "fixed" as const, body: 0, link, site: -1,
        transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      });
      const { staging } = relateBodies({
        bodies: [{ rig }],
        end: 1,
        relations: Array.from({ length: count }, (_, i) => ({
          id: `rel-${i}`, a: { type: "fixed" as const, body: -1, link: -1, site: -1, transform: { position: { x: i, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } }, b: site(2),
        })),
      });
      let stmtReads = 0;
      const watchedStatements = staging.statements.map((one) => ({
        ...one,
        get statement() { ++stmtReads; return one.statement; },
      }));
      const found = acceptStaged(AutoMovieKinematicsStatementReads.find({
        staging: { ...staging, statements: watchedStatements },
      }));
      return { found, stmtReads };
    };
    const small = measureCount(8);
    const large = measureCount(16);
    assert.ok(small.stmtReads > 0);
    assert.equal(large.stmtReads, 2 * small.stmtReads);
    assert.deepEqual(measureCount(8).found, small.found);
  });
});

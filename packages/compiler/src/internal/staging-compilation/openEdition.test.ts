import type {
  IAutoMovieMotionInterval,
  IAutoMovieStaging,
  IAutoMovieStagingBody,
  IAutoMovieStagingCompilation,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { read } from "../test/read";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { createDrive } from "../test/trial/createDrive";
import { goalOnPlace } from "../test/trial/goalOnPlace";
import { momentAt } from "../test/trial/momentAt";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { stageLimbWalk } from "../test/trial/stageLimbWalk";
import { timeStaging } from "../test/trial/timeStaging";
import { watchStaging } from "../test/watchStaging";
import { changedBodies } from "./changedBodies";
import { sameBodies } from "./sameBodies";

interface ISession {
  readonly compile: (staging: IAutoMovieStaging) => IAutoMovieStagingCompilation;

  /** Units of a pass that were asked for since the last call, computed or not. */
  readonly asked: (pass: string) => readonly string[];

  /** Parts of the time of a statement that were tested since the last call. */
  readonly tested: () => readonly ITested[];
  readonly close: () => void;
}

interface ITested extends IAutoMovieMotionInterval {
  /** Where the statement is declared. */
  readonly path: readonly string[];
}

function openSession(): ISession {
  const asked = new Map<string, string[]>();
  const tested: ITested[] = [];
  // An answer that stands comes back as the object that it was. A part
  // that was tested is a new one, whatever the test has found.
  const known = new WeakSet<object>();
  const { compile, database } = watchStaging({
    asked: (record, unit) => {
      const name: string = record.replace("stagingCompilation.", "");
      asked.set(name, [...(asked.get(name) ?? []), unit]);
    },
    watch: ({ checkBase }) => ({
      checkBase: (unit, props) => {
        const { prepared, staging } = props;
        assert.ok(prepared !== undefined);
        return checkBase(unit, {
          ...props,
          prepared: {
            ...prepared,
            parts: (look, rig, statement) => prepared.parts(look, rig, (number) => {
              const answers = statement(number);
              const { path } = staging.statements[number]!.address;
              for (const one of answers.flatMap(({ parts }) => parts ?? [])) {
                if (!known.has(one)) tested.push({ path, start: one.start, end: one.end });
                known.add(one);
              }
              return answers;
            }),
          },
        });
      },
    }),
  });
  return {
    compile: (staging) => {
      asked.clear();
      tested.length = 0;
      const compiled = read(database, (context) => compile(context, { staging }));
      assert.ok(compiled.value !== null);
      return compiled.value;
    },
    asked: (pass) => asked.get(pass) ?? [],
    tested: () => tested,
    close: () => database.close(),
  };
}

const alone: IAutoMovieStaging = stageLimbWalk("flat", "walk");

/** The walk of another body on the same ground, under names of its own. */
const other: IAutoMovieStaging = JSON.parse(
  JSON.stringify(alone)
    .replaceAll("\"walk", "\"other")
    .replaceAll("\"body\":\"a\"", "\"body\":\"b\"")
    .replaceAll("\"bodies\":[\"a\"]", "\"bodies\":[\"b\"]")
    .replaceAll("\"id\":\"a\"", "\"id\":\"b\""),
) as IAutoMovieStaging;

/** Two walks side by side. The foot of `a` swings through `height` in its second step. */
function stagePair(height: number): IAutoMovieStaging {
  const [, , walk] = alone.statements;
  const [, , next] = other.statements;
  const text: string = JSON.stringify(walk);
  const swing: number = text.indexOf("\"swing2\"");
  const edited: string = text.slice(0, swing) + text.slice(swing).replace("\"value\":0.14", `"value":${height}`);
  assert.equal(edited === text, height === 0.14);
  return {
    ...alone,
    bodies: [...alone.bodies, other.bodies[1]!],
    statements: [...alone.statements.slice(0, 2), JSON.parse(edited) as typeof walk & object, next!],
  };
}

const placeCrate = (y: number, fixed: boolean): IAutoMovieStagingBody => placeBody(
  "crate",
  createBlockRig({ id: "crate", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, sites: [] }),
  { place: { ...TRIAL_ORIGIN, position: { x: 6, y, z: 0 } } },
  fixed,
);
const crate: IAutoMovieStagingBody = placeCrate(0.1, true);
const falling: IAutoMovieStagingBody = placeCrate(1, false);

/** The staging with a choice at a second, where one leg ends and the next one begins. */
const chooseAt = (staging: IAutoMovieStaging, second: number): IAutoMovieStaging => ({
  ...staging,
  bodies: [...staging.bodies, crate],
  statements: [
    ...staging.statements,
    momentAt("decides", second),
    {
      type: "choice", id: "chooses", at: atMoment("decides"),
      groups: [{
        id: "far", statements: [],
        when: {
          type: "within", within: { least: 1 },
          measure: { type: "distance", from: TRIAL_WORLD, to: onBody("crate"), along: { x: 1, y: 0, z: 0 } },
        },
      }],
    },
  ],
});

test("independent wanted edit follows a changed starting frame through a fixed carrier in one direction", () => {
  const stage = (x: number, y: number): IAutoMovieStaging => {
    const drive = createDrive([goalOnPlace("raise", atMoment("half"), onBody("probe"), { x: 1, y, z: 0 })]);
    const [cart, crate, box] = drive.bodies;
    const probe = createBlockRig({ id: "probe", half: { x: 0.05, y: 0.05, z: 0.05 }, mass: 1, sites: [] });
    return {
      ...drive,
      bodies: [
        cart!,
        { ...box!, start: { in: TRIAL_WORLD, place: { ...TRIAL_ORIGIN, position: { x, y: 0, z: 0 } } } },
        { ...crate!, start: { ...crate!.start!, in: onBody("box") } },
        placeBody("probe", probe, { in: onBody("crate") }, true),
      ],
    };
  };
  const first = stage(1, 1);
  const shifted = stage(1.2, 1);
  const moved = stage(1, 2);
  const from = timeStaging(first);
  const to = timeStaging(shifted);
  const changes = (second: number) => changedBodies({
    before: from, after: from, tracked: [], second, begun: ["box"],
  });
  assert.deepEqual(changes(0), new Set(["box", "crate", "probe"]));
  assert.deepEqual(changes(1), new Set(["box"]));
  assert.deepEqual(sameBodies(from, to, []), new Set([0]));
  assert.deepEqual(sameBodies(to, from, []), new Set([0]));
  assert.deepEqual(sameBodies(from, timeStaging(moved), []), new Set([0, 1, 2]));
  const ambiguous = {
    ...from,
    staging: {
      ...from.staging,
      statements: from.staging.statements.map((one, index) =>
        index === 1 ? { ...one, address: from.staging.statements[0]!.address } : one),
    },
  };
  assert.deepEqual(sameBodies(from, ambiguous, []), new Set());
  assert.deepEqual(sameBodies(ambiguous, from, []), new Set());
  const session = openSession();
  try {
    for (const stage of [first, shifted, first, moved]) {
      const fresh = openSession();
      try {
        assert.deepEqual(session.compile(stage), fresh.compile(stage));
      } finally {
        fresh.close();
      }
    }
  } finally {
    session.close();
  }
});

describe("Another edition of a staging of two that walk side by side", (): void => {
  const before: IAutoMovieStaging = stagePair(0.14);
  const edited: IAutoMovieStaging = stagePair(0.16);
  const [ground, a, b] = edited.bodies as readonly [IAutoMovieStagingBody, IAutoMovieStagingBody, IAutoMovieStagingBody];
  const lower: IAutoMovieStagingBody = {
    ...ground, start: { ...ground.start!, place: { ...TRIAL_ORIGIN, position: { x: 0, y: -0.501, z: 0 } } },
  };
  test("writing the material friction and undoing it reopens only the walker that used the material", (): void => {
    const withFriction = (friction?: number): IAutoMovieStaging => ({
      ...before,
      statements: before.statements.map((group) => group.type !== "group" || group.id !== "walk" ? group : {
        ...group,
        statements: group.statements.map((one) => {
          if (one.type !== "relation" || one.id !== "rightIn") return one;
          const { friction: prior, ...rest } = one;
          assert.equal(prior, 0.8);
          return friction === undefined ? rest : { ...rest, friction };
        }),
      }),
    });
    const derived = withFriction();
    const written = withFriction(0.7);
    const left = timeStaging(derived);
    const right = timeStaging(written);
    const index = left.staging.statements.findIndex(({ address }) =>
      address.path[0] === "walk" && address.path.at(-1) === "rightIn");
    const a = left.staging.statements[index]!;
    const b = right.staging.statements[index]!;
    assert.deepEqual(a.statement, b.statement);
    assert.deepEqual([a.materialFriction, b.materialFriction], [true, undefined]);
    for (const [old, now] of [[left, right], [right, left]] as const) {
      assert.deepEqual(sameBodies(old, now, []), new Set([0, 2]));
      assert.deepEqual(changedBodies({ before: old, after: now, tracked: [], second: 0.5 }), new Set(["a"]));
      assert.deepEqual(changedBodies({ before: old, after: now, tracked: [], second: 1.1 }), new Set());
    }

    const session = openSession();
    const fresh = openSession();
    try {
      const original = session.compile(derived);
      assert.deepEqual(session.compile(written), fresh.compile(written));
      const asked = session.asked("pose");
      assert.ok(asked.some((unit) => unit.endsWith("/a")));
      assert.deepEqual(asked.filter((unit) => unit.endsWith("/b")), []);
      assert.deepEqual(session.compile(derived), original);
      assert.deepEqual(session.asked("pose").filter((unit) => unit.endsWith("/b")), []);
    } finally {
      session.close();
      fresh.close();
    }
  });

  const cases: readonly (readonly [edit: string, after: IAutoMovieStaging, stays: boolean, first?: IAutoMovieStaging])[] = [
    ["the swing of one", edited, true],
    ["the swing of one and a thing before both", { ...edited, bodies: [crate, ...edited.bodies] }, true],
    ["the swing of one and the order of both", { ...edited, bodies: [ground, b, a] }, true],
    ["the end", { ...before, statements: [before.statements[0]!, momentAt("last", 3), ...before.statements.slice(2)] }, false],
    ["the ground", { ...before, bodies: [lower, a, b] }, false],
    [
      "the swing of one beside a thing that falls",
      { ...edited, bodies: [...edited.bodies, falling] }, true, { ...before, bodies: [...before.bodies, falling] },
    ],
    [
      "from where a thing falls",
      { ...before, bodies: [...before.bodies, placeCrate(0.8, false)] }, true, { ...before, bodies: [...before.bodies, falling] },
    ],
    ["the swing of one behind a choice", chooseAt(edited, 1), true, chooseAt(before, 1)],
    ["when a choice is made, so that a leg ends otherwise", chooseAt(before, 1.1), false, chooseAt(before, 1)],
  ];
  for (const [edit, after, stays, first = before] of cases)
    test(`gives what a new session gives when it changes ${edit}`, (): void => {
      const [session, fresh]: readonly ISession[] = [openSession(), openSession()];
      try {
        session!.compile(first);
        const kept: IAutoMovieStagingCompilation = session!.compile(after);
        const poses: readonly string[] = session!.asked("pose").filter((unit) => unit.endsWith("/b"));
        assert.deepEqual(kept, fresh!.compile(after));
        assert.ok(fresh!.asked("pose").some((unit) => unit.endsWith("/b")));
        if (stays) assert.deepEqual(poses, []);
        else assert.ok(poses.length > 0);
      } finally {
        session!.close();
        fresh!.close();
      }
    });

  test("tests no statement of the other walk again when one swing changes, and none of the foot that stands meanwhile", (): void => {
    const session: ISession = openSession();
    /** How many parts of each walk a compilation tests, and of the left foot while the right one swings. */
    const count = (staging: IAutoMovieStaging): readonly number[] => {
      session.compile(staging);
      const tested = session.tested();
      return [
        ...["walk", "other"].map((name) => tested.filter(({ path }) => path[0]!.startsWith(name)).length),
        tested.filter(({ path, start, end }) =>
          path[0] === "walk" && path.at(-1) === "leftStep" && start < 1.4 && end > 1).length,
      ];
    };
    try {
      const [own, others, stood] = count(before);
      assert.ok(own! > 0 && others! > 0 && stood! > 0);
      assert.ok(session.asked("pose").some((unit) => unit.endsWith("/b")));
      for (const height of [0.16, 0.15]) {
        const [again, beside, standing] = count(stagePair(height));
        assert.deepEqual([beside, standing], [0, 0]);
        assert.ok(again! > 0 && again! < own! / 2, `${again} of ${own}`);
        // A solve measures statements too, so none may ask for the other walk.
        assert.deepEqual(session.asked("pose").filter((unit) => unit.endsWith("/b")), []);
      }
    } finally {
      session.close();
    }
  });

  test("gives what a new session gives after a row of edits of both", (): void => {
    const [session, fresh]: readonly ISession[] = [openSession(), openSession()];
    try {
      session!.compile(before);
      session!.compile(edited);
      const { bodies, statements } = stagePair(0.15);
      const last: IAutoMovieStaging = { ...before, bodies: [...bodies, crate], statements };
      assert.deepEqual(session!.compile(last), fresh!.compile(last));
    } finally {
      session!.close();
      fresh!.close();
    }
  });
});

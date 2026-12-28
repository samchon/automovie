import type {
  IAutoMovieInstantNamed,
  IAutoMovieInstantReference,
  IAutoMovieResolvedStaging,
  IAutoMovieStagingCycle,
  IAutoMovieStagingGroup,
  IAutoMovieStagingInstant,
  IAutoMovieStagingStatement,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { acceptStaged } from "../test/acceptStaged";
import { readStaged } from "../test/readStaged";
import { refuseStaged } from "../test/refuseStaged";
import { stageSixLegged } from "../test/stageSixLegged";

const at = (
  id: string,
  extra: Partial<IAutoMovieInstantNamed> = {},
): IAutoMovieInstantNamed => ({ type: "instant", id, ...extra });

const START: IAutoMovieStagingInstant = {
  type: "instant", id: "start", at: { type: "second", second: 0 },
};

/** An instant with a moment of its own. */
const mark = (id: string): IAutoMovieStagingInstant => ({
  type: "instant", id, bounds: [{ after: at("start"), least: 1 }],
});

/** A statement that asks for one moment. */
const asks = (
  id: string,
  moment: IAutoMovieInstantReference,
): IAutoMovieStagingStatement => ({
  type: "condition", id, when: { type: "moment", at: moment },
  that: {
    type: "within", within: { most: 9 },
    measure: { type: "distance", from: { type: "world" }, to: { type: "body", body: "walker", frame: "hub" } },
  },
});

const group = (
  id: string,
  label: string | undefined,
  ...statements: readonly IAutoMovieStagingStatement[]
): IAutoMovieStagingGroup => ({
  type: "group", id, ...(label === undefined ? {} : { label }), statements,
});

const cycle = (
  id: string,
  label: string | undefined,
  count: number,
  ...members: IAutoMovieStagingCycle["members"]
): IAutoMovieStagingCycle => ({
  type: "cycle", id, ...(label === undefined ? {} : { label }), from: at("start"),
  until: { type: "passes", count }, period: { least: 1, most: 1 }, members,
});

const read = (
  ...statements: readonly IAutoMovieStagingStatement[]
): IAutoMovieResolvedStaging =>
  acceptStaged(readStaged(stageSixLegged([START, ...statements])));

/** Reason of the first finding of a staging. */
const refused = (
  ...statements: readonly IAutoMovieStagingStatement[]
): string =>
  refuseStaged(readStaged(stageSixLegged([START, ...statements])))[0]!.reason;

/** The instants that each occurrence of a statement names, with the path and the passes of each. */
function named(
  { statements }: IAutoMovieResolvedStaging,
  id: string,
): readonly (string | undefined)[] {
  return statements
    .filter(({ address }): boolean => address.path.at(-1) === id)
    .map(({ from }): string | undefined => {
      const found = statements.find(
        (one): boolean =>
          one.statement.type === "instant" && one.from === from,
      )?.address;
      return found && [...found.path, ...found.passes].join("/");
    });
}

test("an id of a labelled scope never takes a plain name that comes from elsewhere", (): void => {
  for (const id of ["begin", "end", "way", "arrival"]) {
    const both: readonly IAutoMovieStagingStatement[] = [
      asks("plain", at(id)), asks("own", at(`@act/${id}`)),
    ];
    const cases: readonly (readonly [IAutoMovieStagingStatement, string])[] = [
      [group("hoist", "act", mark(id), ...both), `hoist/${id}`],
      [group("hoist", "act", mark(id), group("hook", undefined, ...both)), `hoist/${id}`],
      [group("hoist", "act", mark(id), cycle("strokes", undefined, 1, { phase: 0, statements: both })), `hoist/${id}`],
      [group("hoist", "act", mark(id), {
        type: "choice", id: "side", at: at("start"), groups: [{ id: "left", statements: both }],
      }), `hoist/${id}`],
      [cycle("strokes", "act", 1, { phase: 0, statements: [mark(id), ...both] }), `strokes/${id}/0`],
    ];
    for (const [act, own] of cases) {
      const found: IAutoMovieResolvedStaging = read(mark(id), act);
      assert.deepEqual(named(found, "plain"), [id]);
      assert.deepEqual(named(found, "own"), [own]);
    }
  }
});

test("a label leads to the innermost scope that has the id, and two dots leave one of that label", (): void => {
  const found: IAutoMovieResolvedStaging = read(
    mark("end"),
    group(
      "door", "act", mark("end"), mark("latch"),
      group(
        "leaf", "act", mark("end"),
        group(
          "hinge", undefined, mark("end"),
          asks("near", at("@act/end")), asks("far", at("@act/../end")),
          asks("only", at("@act/latch")), asks("into", at("@act/leaf/end")),
          asks("plain", at("end")), asks("outer", at("../end")),
        ),
      ),
    ),
    asks("outside", at("door/leaf/end")),
  );
  const expected: Readonly<Record<string, string>> = {
    near: "door/leaf/end", far: "door/end", only: "door/latch", into: "door/leaf/end",
    plain: "door/leaf/hinge/end", outer: "end", outside: "door/leaf/end",
  };
  for (const [id, path] of Object.entries(expected))
    assert.deepEqual(named(found, id), [path], id);
});

test("a name with a label takes a pass like any other", (): void => {
  const found: IAutoMovieResolvedStaging = read(
    mark("down"),
    cycle("steps", "walk", 3, {
      phase: 0,
      statements: [
        mark("down"), asks("before", at("@walk/down", { later: -1 })), asks("beside", at("down")),
      ],
    }),
    group(
      "press", "act",
      cycle("strokes", "walk", 2, { phase: 0, statements: [mark("up")] }),
      asks("last", at("@act/up", { pass: -1 })),
    ),
    asks("first", at("down", { pass: 0 })),
  );
  assert.deepEqual(named(found, "before").slice(1), ["steps/down/0", "steps/down/1"]);
  assert.deepEqual(named(found, "beside"), ["down", "down", "down"]);
  assert.deepEqual(named(found, "last"), ["press/strokes/up/1"]);
  assert.deepEqual(named(found, "first"), ["steps/down/0"]);
});

test("a pass is named through the groups around its cycle", (): void => {
  const strokes: IAutoMovieStagingCycle = cycle("strokes", undefined, 2, {
    phase: 0.5,
    statements: [mark("up"), group("hand", undefined, mark("open"))],
    before: [mark("ready")],
  });
  const works = (...inner: readonly IAutoMovieStagingStatement[]): IAutoMovieStagingStatement =>
    group("works", undefined, group("press", undefined, ...inner));
  const found: IAutoMovieResolvedStaging = read(
    works(strokes),
    asks("last", at("works/press/up", { pass: -1 })), asks("inner", at("works/press/hand/open", { pass: 0 })),
  );
  assert.deepEqual(named(found, "last"), ["works/press/strokes/up/1"]);
  assert.deepEqual(named(found, "inner"), ["works/press/strokes/hand/open/0"]);
  for (const id of ["works/press/ready", "works/press/strokes/up", "works/up", "works/press/none/up"])
    assert.match(refused(works(strokes), asks("lost", at(id, { pass: 0 }))), /a statement of a cycle in reach/u, id);
  assert.match(
    refused(works(strokes, cycle("pulls", undefined, 1, { phase: 0, statements: [mark("up")] })), asks("both", at("works/press/up", { pass: 0 }))),
    /"strokes" and "pulls" both have "up"/u,
  );
});

test("an act reads the same with a label as with the two dots that it replaces", (): void => {
  const reading = (label: string | undefined): readonly unknown[] => {
    const own = (id: string): string => (label === undefined ? id : `@${label}/${id}`);
    const out = (id: string, scopes: number): string =>
      label === undefined ? "../".repeat(scopes) + id : id;
    const act: IAutoMovieStagingGroup = {
      ...group(
        "act", label,
        { type: "instant", id: "begin", bounds: [{ after: at(out("begin", 1)), least: 0.2 }] },
        { type: "instant", id: "end", bounds: [{ after: at(own("begin")), least: 2 }] },
        {
          ...cycle("steps", undefined, 2, {
            phase: 0.25,
            statements: [
              { type: "instant", id: "down" },
              asks("follows", at("down", { later: 1 })), asks("leaves", at(out("begin", 2))),
            ],
          }),
          from: at(own("begin")),
        },
        {
          type: "choice", id: "side", at: at(own("end")),
          groups: [{ id: "left", statements: [asks("closes", at(own("end"))), asks("beyond", at(out("end", 2)))] }],
        },
        { type: "manner", id: "calm", body: "walker", during: { type: "interval", from: at(own("begin")), to: at(own("end")) } },
      ),
      until: at("cut"),
    };
    const { moments, durations, statements } = read(mark("begin"), mark("end"), mark("cut"), act);
    return [
      moments, durations,
      statements.map((one) => [one.address, one.from, one.to, one.moments, one.cuts, one.rank]),
    ];
  };
  assert.deepEqual(reading("act"), reading(undefined));
});

test("a statement finds its own edge where another one in reach has its id", (): void => {
  // The free instant of a pass comes no earlier than its pass, although it has the id of the cycle.
  const { durations, statements, moments } = read(
    cycle("steps", undefined, 2, { phase: 0, statements: [{ type: "instant", id: "steps" }] }),
  );
  const begins: readonly number[] = statements
    .filter(({ address }): boolean => address.passes.length === 1)
    .map(({ from }): number => durations.find(({ to, statement }): boolean => to === from && statement !== null)!.from);
  // The cycle begins at the start, and its second pass has the first moment that it makes.
  assert.equal(begins.length, 2);
  assert.equal(begins[0], statements[0]!.from);
  assert.deepEqual(moments[begins[1]!]!.statement, { path: ["steps"], passes: [1] });
  assert.equal(moments[begins[1]!]!.side, "begin");
});

test("an edge of an outer cycle has the phase of the member that holds the inner one", (): void => {
  const edge = (side: "begin" | "end"): IAutoMovieInstantReference => ({
    type: "edge", statement: "laps", side,
  });
  const beyond: IAutoMovieInstantReference = {
    type: "between", from: edge("begin"), to: edge("end"), passed: "cycle", share: 1.25,
  };
  const { statements } = read(
    cycle("laps", undefined, 3, {
      phase: 0.5,
      statements: [
        asks("begins", edge("begin")), asks("ends", edge("end")), asks("passes", beyond),
        cycle("steps", undefined, 2, {
          phase: 0.25,
          statements: [asks("begins", edge("begin")), asks("ends", edge("end")), asks("passes", beyond)],
        }),
      ],
    }),
  );
  for (const id of ["begins", "ends", "passes"])
    for (const lap of [0, 1, 2]) {
      const [own, ...inner] = statements
        .filter(({ address: { path, passes } }): boolean => path.at(-1) === id && passes[0] === lap)
        .map(({ from }): number => from);
      assert.deepEqual(inner, [own, own], `${id} in lap ${lap}`);
    }
});

test("a name that finds nothing through its label is told with the names in reach", (): void => {
  const inside = (name: string, label: string = "act"): string =>
    refused(group("hoist", label, mark("end"), asks("inner", at(name))));
  assert.match(inside("end"), /named "@act\/end"/u);
  assert.match(inside("@act/start"), /named "start"/u);
  assert.match(inside("@other/end"), /no group and no cycle around it has the label "other"/u);
  assert.match(inside("@act/../end"), /only 1 around it has the label "act"/u);
  assert.match(inside("../start"), /nothing lies outside the staging/u);
  const [finding] = refuseStaged(readStaged(stageSixLegged([
    START, group("hoist", "act", mark("end"), asks("inner", at("nothing"))),
  ])));
  assert.ok(finding?.feasible?.kind === "alternatives");
  assert.deepEqual(finding.feasible.values, ["@act/end", "@act/inner", "start", "hoist"]);
});

test("an id and a label keep the signs of a path out", (): void => {
  const kinds = (statement: IAutoMovieStagingStatement): readonly unknown[] =>
    refuseStaged(readStaged(stageSixLegged([START, statement])))
      .map(({ kind, segments }) => [kind, segments.at(-1)]);
  assert.deepEqual(kinds(mark("@end")), [["range", "id"]]);
  assert.deepEqual(kinds(group("hoist", "a/b", mark("end"))), [["range", "label"]]);
  assert.deepEqual(kinds(cycle("strokes", "@act", 1, { phase: 0, statements: [mark("end")] })), [["range", "label"]]);
  assert.deepEqual(kinds(group("hoist", "", mark("end"))), [["missing", "label"]]);
});

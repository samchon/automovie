import type {
  AutoMovieStagingFindingKind,
  IAutoMovieCompilerRegistry,
  IAutoMovieFrameReference,
  IAutoMovieResolvedDuration,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedFrameDerived,
  IAutoMovieResolvedStaging,
  IAutoMovieResolvedStatement,
  IAutoMovieStagingStatement,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { acceptStaged } from "../test/acceptStaged";
import { readStaged } from "../test/readStaged";
import { refuseStaged } from "../test/refuseStaged";
import { stageSixLegged } from "../test/stageSixLegged";

test("a cycle shifts the same held frame across scopes and leaves a nearer namesake alone", (): void => {
  function held(id: string): IAutoMovieFrameReference {
    return {
      type: "held", frame: { type: "body", body: "walker", frame: "hub" }, at: { type: "instant", id },
    };
  }
  function aim(id: string, origin: string): IAutoMovieStagingStatement {
    return {
      type: "goal", id, when: { type: "moment", at: { type: "edge", statement: "steps", side: "begin" } },
      aim: { type: "frame", frame: { type: "body", body: "walker", frame: "tip-0" }, in: held(origin) },
    };
  }
  const { statements }: IAutoMovieResolvedStaging = acceptStaged(readStaged(stageSixLegged([
    { type: "instant", id: "start", at: { type: "second", second: 0 } },
    {
      type: "cycle", id: "steps", from: { type: "instant", id: "start" }, until: { type: "passes", count: 3 }, period: { prefers: 1 },
      shift: { in: held("start"), by: { position: { x: 0, y: 0, z: 0.25 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
      members: [{ phase: 0, statements: [
        { type: "instant", id: "start", bounds: [{ after: { type: "edge", statement: "steps", side: "begin" }, least: 0.1, most: 0.1 }] },
        aim("outer", "../start"),
        aim("inner", "start"),
      ] }],
    },
  ])));
  function offsets(id: string): readonly number[] {
    return statements.filter(({ address }: IAutoMovieResolvedStatement): boolean => address.path.at(-1) === id).map(({ frames }: IAutoMovieResolvedStatement): number => {
      const frame: IAutoMovieResolvedFrameDerived | undefined = frames.find((one: IAutoMovieResolvedFrame): one is IAutoMovieResolvedFrameDerived => one.type === "derived");
      assert.ok(frame?.type === "derived");
      return frame.rule.type === "offset" ? frame.rule.by.position.z : 0;
    });
  }
  assert.deepEqual(offsets("inner"), [0, 0, 0]);
  assert.deepEqual(offsets("outer"), [0, 0.25, 0.5]);
});

test("a cycle shifts a held frame named from a nested group but still rejects duplicate ids in one pass", (): void => {
  function held(id: string): IAutoMovieFrameReference {
    return {
      type: "held", frame: { type: "body", body: "walker", frame: "hub" }, at: { type: "instant", id },
    };
  }
  const local: IAutoMovieStagingStatement = {
    type: "group", id: "local", statements: [
      { type: "instant", id: "start", bounds: [{ after: { type: "edge", statement: "steps", side: "begin" }, least: 0.1, most: 0.1 }] },
      {
        type: "goal", id: "outer", when: { type: "moment", at: { type: "edge", statement: "steps", side: "begin" } },
        aim: { type: "frame", frame: { type: "body", body: "walker", frame: "tip-0" }, in: held("../../start") },
      },
    ],
  };
  function read(statements: readonly IAutoMovieStagingStatement[]): ReturnType<typeof readStaged> {
    return readStaged(stageSixLegged([
      { type: "instant", id: "start", at: { type: "second", second: 0 } },
      {
        type: "cycle", id: "steps", from: { type: "instant", id: "start" }, until: { type: "passes", count: 2 }, period: { prefers: 1 },
        shift: { in: held("start"), by: { position: { x: 0, y: 0, z: 0.25 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
        members: [{ phase: 0, statements }],
      },
    ]));
  }
  assert.ok(refuseStaged(read([local, local])).some(({ kind, value }: IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>): boolean => kind === "duplicate" && value === "local"));
  const frame: IAutoMovieResolvedFrameDerived | undefined = acceptStaged(read([local])).statements.at(-1)!.frames.find((one: IAutoMovieResolvedFrame): one is IAutoMovieResolvedFrameDerived => one.type === "derived");
  assert.ok(frame?.rule.type === "offset");
  assert.equal(frame.rule.by.position.z, 0.25);
});

test("a cycle shifts from the enclosing clock even when a chosen group also names that clock", (): void => {
  const local: IAutoMovieStagingStatement = {
    type: "choice", id: "which", at: { type: "edge", statement: "steps", side: "begin" },
    groups: [{ id: "taken", statements: [
      { type: "instant", id: "start", bounds: [{ after: { type: "instant", id: "../start" }, least: 0.1, most: 0.1 }] },
      { type: "instant", id: "here", bounds: [{ after: { type: "instant", id: "start" }, least: 0.2, most: 0.2 }] },
    ] }],
  };
  const { statements, durations }: IAutoMovieResolvedStaging = acceptStaged(readStaged(stageSixLegged([
    { type: "instant", id: "start", at: { type: "second", second: 0 } },
    {
      type: "cycle", id: "steps", from: { type: "instant", id: "start" }, until: { type: "passes", count: 1 }, period: { prefers: 1 },
      members: [{ phase: 0, statements: [local] }],
    },
  ])));
  function moment(name: string): number {
    return statements.find(({ address }: IAutoMovieResolvedStatement): boolean => address.path.join("/") === name)!.from;
  }
  const outer: number = moment("start");
  const inner: number = moment("steps/which/taken/start");
  const here: number = moment("steps/which/taken/here");
  assert.ok(durations.some(({ from, to, least }: IAutoMovieResolvedDuration): boolean => from === outer && to === inner && least === 0.1));
  assert.ok(durations.some(({ from, to, least }: IAutoMovieResolvedDuration): boolean => from === inner && to === here && least === 0.2));
});

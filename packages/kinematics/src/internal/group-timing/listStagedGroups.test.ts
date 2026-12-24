import type { IAutoMovieResolvedStaging, IAutoMovieStagedEvent, IAutoMovieStagedGroup } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { listStagedGroups } from "./listStagedGroups";

type Address = IAutoMovieStagedGroup["statement"];

const event = (kind: IAutoMovieStagedEvent["kind"], second: number, statement: Address): IAutoMovieStagedEvent => ({
  kind, second, statement, bodies: new Int32Array(), relation: -1, normal: null, point: null, impulse: null, speed: null,
});

/** Statements whose events are given, each with its declared tree. */
const list = (statements: readonly unknown[], events: readonly IAutoMovieStagedEvent[], silent: readonly Address[] = []): readonly IAutoMovieStagedGroup[] =>
  listStagedGroups(
    {
      staging: { statements },
      statements: [...events.map(({ statement }) => statement), ...silent].map((address) => ({ address })),
    } as unknown as IAutoMovieResolvedStaging,
    { instants: [], events },
  );

test("a group in a cycle lasts once for each pass, and the cycle over all of them", (): void => {
  const step = (pass: number): Address => ({ path: ["walk", "step", "stand"], passes: [pass] });
  const groups: readonly IAutoMovieStagedGroup[] = list(
    [{ id: "walk", type: "cycle", members: [{ phase: 0, statements: [{ id: "step", type: "group", statements: [{ id: "stand", type: "hold" }] }] }] }],
    [event("begin", 1, step(0)), event("end", 2, step(0)), event("begin", 2, step(1)), event("end", 3, step(1))],
  );
  assert.deepEqual(groups, [
    { statement: { path: ["walk"], passes: [] }, interval: { start: 1, end: 3 } },
    { statement: { path: ["walk", "step"], passes: [0] }, interval: { start: 1, end: 2 } },
    { statement: { path: ["walk", "step"], passes: [1] }, interval: { start: 2, end: 3 } },
  ]);
});

test("a choice lasts as the group that it took", (): void => {
  const dig: Address = { path: ["next", "dig", "press"], passes: [] };
  const groups: readonly IAutoMovieStagedGroup[] = list(
    [{ id: "next", type: "choice", groups: [{ id: "rest", statements: [] }, { id: "dig", statements: [{ id: "press", type: "hold" }] }] }],
    [event("begin", 4, dig), event("end", 6, dig)],
  );
  assert.deepEqual(groups.map(({ statement }) => statement.path), [["next"], ["next", "dig"]]);
  for (const { interval } of groups)
    assert.deepEqual(interval, { start: 4, end: 6 });
});

test("a statement outside every group makes none, and a group in which nothing happened is left out", (): void => {
  assert.deepEqual(
    list(
      [{ id: "stand", type: "hold" }, { id: "late", type: "group", statements: [{ id: "push", type: "hold" }] }],
      [event("begin", 0, { path: ["stand"], passes: [] })],
      [{ path: ["late", "push"], passes: [] }],
    ),
    [],
  );
});

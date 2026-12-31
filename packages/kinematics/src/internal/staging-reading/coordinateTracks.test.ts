import { AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";
import type {
  IAutoMovieInstantNamed,
  IAutoMovieStaging,
  IAutoMovieStagingCurve,
  IAutoMovieStagingGroup,
  IAutoMovieStagingInstant,
  IAutoMovieStagingKeys,
  IAutoMovieStagingNumber,
  IAutoMovieStagingStatement,
  IAutoMovieStagingTracks,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { acceptStaged } from "../test/acceptStaged";
import { readStaged } from "../test/readStaged";
import { stageSixLegged } from "../test/stageSixLegged";
import { coordinateTracks } from "./coordinateTracks";

interface IExpanded {
  readonly end: IAutoMovieStagingInstant;
  readonly statements: IAutoMovieStagingGroup["statements"];
}

function tracks(source: IAutoMovieStagingTracks["source"]): IExpanded {
  const group: IAutoMovieStagingGroup = {
    type: "group", id: "move",
    statements: [
      { type: "instant", id: "first", at: { type: "second", second: 0 } },
      { type: "group", id: "active", statements: [], until: { type: "instant", id: "cut" } },
    ],
    tracks: { body: "walker", from: "first", end: "last", into: "active", prefix: "axis", rank: 120, ramp: 0.2, source },
  };
  const staging: IAutoMovieStaging = stageSixLegged([group, { type: "instant", id: "cut", at: { type: "second", second: 1 } }]);
  const report: AutoMovieGeometryRigReadingOperations.IReadingReport = AutoMovieGeometryRigReadingOperations.openReport("tracks");
  const result: IAutoMovieStaging = coordinateTracks(staging, report);
  assert.deepEqual(report.errors, []);
  const expanded: IAutoMovieStagingStatement = result.statements[0]!;
  assert.ok(expanded.type === "group");
  const [, end, active]: IAutoMovieStagingGroup["statements"] = expanded.statements;
  assert.ok(end?.type === "instant" && end.id === "last");
  assert.ok(active?.type === "group" && active.id === "active");
  assert.deepEqual(active.until, { type: "instant", id: "cut" });
  assert.equal(coordinateTracks(result, report), result);
  assert.equal(group.statements.length, 2);
  return { end, statements: active.statements };
}

test("table crossings follow reversals, exact rows and holds without repeated keys", (): void => {
  const { end, statements: [track] }: IExpanded = tracks({
    type: "samples",
    samples: [
      { second: 0, number: -1 }, { second: 4, number: 3 },
      { second: 6, number: 1 }, { second: 7, number: 1 },
      { second: 8, number: 0.5 }, { second: 11, number: 2 },
    ],
    reads: [{ of: "upper-0", owned: true, rows: [{ number: 0, value: 5 }, { number: 1, value: 15 }, { number: 2, value: 12 }] }],
  });
  assert.equal(end.bounds?.[0]?.most, 11);
  assert.ok(track?.type === "keys" && track.id === "axis0");
  assert.equal(track.rank, 120);
  assert.deepEqual(track.keys.map(({ at, values }: IAutoMovieStagingKeys.IKey): [IAutoMovieInstantNamed["offset"] | false, IAutoMovieStagingNumber] => [at.type === "instant" && at.offset, values[0]!.value]), [
    [0, 5], [1, 5], [2, 15], [3, 12], [4, 12],
    [5, 12], [6, 15], [7, 15], [8, 10], [9, 15], [11, 12],
  ]);
});

test("intervals share their marks across owned and additive coordinates", (): void => {
  const { end, statements: [owned, added] }: IExpanded = tracks({
    type: "intervals", change: 0.5, owns: [{ of: "upper-0", value: -20 }],
    shapes: { up: [{ of: "upper-0", value: 30 }, { of: "lower-0", value: 8 }] },
    cues: [{ shape: "up", begin: 0.5, end: 0.75, share: 0.5 }, { shape: "up", begin: 2, end: 3 }],
  });
  assert.equal(end.bounds?.[0]?.most, 3.25);
  assert.ok(owned?.type === "keys" && added?.type === "addition" && added.law.type === "keys");
  assert.equal(added.id, "axis1");
  assert.equal(added.ramp, 0.2);
  assert.deepEqual(owned.keys.map(({ at, values }: IAutoMovieStagingKeys.IKey): [IAutoMovieInstantNamed["offset"] | false, IAutoMovieStagingNumber] => [at.type === "instant" && at.offset, values[0]!.value]), [
    [0, -20], [0.25, -20], [0.625, -5], [1, -20], [1.75, -20], [2.25, 10], [2.75, 10], [3.25, -20],
  ]);
  assert.deepEqual(added.law.curve.keys.map(({ value }: IAutoMovieStagingCurve.IKey): IAutoMovieStagingNumber => value), [0, 0, 4, 0, 0, 8, 8, 0]);
});

test("intervals share findings at their source without dropping other statements", (): void => {
  const report: AutoMovieGeometryRigReadingOperations.IReadingReport = AutoMovieGeometryRigReadingOperations.openReport("tracks");
  const staging: IAutoMovieStaging = stageSixLegged([{
    type: "group", id: "series",
    statements: [{ type: "instant", id: "first", at: { type: "second", second: 0 } }],
    tracks: {
      body: "walker", from: "first", end: "last", into: "absent", prefix: "axis", ramp: 0,
      source: { type: "intervals", change: 0.2, owns: [], shapes: {}, cues: [{ shape: "unknown", begin: 0, end: 1 }] },
    },
  }]);
  const result: IAutoMovieStaging = coordinateTracks(staging, report);
  assert.deepEqual(report.errors.map(({ segments }: AutoMovieGeometryRigReadingOperations.IReadingFinding): string => segments.join(".")), [
    "statements.0.tracks.into", "statements.0.tracks.source.cues.0.shape",
  ]);
  const first: IAutoMovieStagingStatement = result.statements[0]!;
  assert.ok(first.type === "group");
  assert.deepEqual(first.statements.map(({ id }: IAutoMovieStagingStatement): string => id), ["first"]);
});

test("tracks keep the clock of their group whether it, the child or both have a label", (): void => {
  const LABELS: readonly (readonly [group?: string, child?: string])[] = [
    [], ["act"], [undefined, "act"], ["act", "act"], ["act", "other"],
  ];
  for (const [label, inner] of LABELS) {
    const marks = (first: number, last: number): readonly IAutoMovieStagingStatement[] => [
      { type: "instant", id: "first", at: { type: "second", second: first } },
      { type: "instant", id: "shown", at: { type: "second", second: last } },
    ];
    const { statements } = acceptStaged(readStaged(stageSixLegged([{
      type: "group", id: "series", ...(label === undefined ? {} : { label }),
      statements: [
        ...marks(0.5, 0.75),
        { type: "group", id: "active", ...(inner === undefined ? {} : { label: inner }), statements: marks(0.25, 1) },
      ],
      tracks: {
        body: "walker", from: "first", end: "last", into: "active", prefix: "axis", ramp: 0,
        source: {
          type: "intervals", change: 0.1, owns: [{ of: "upper-0", value: 10 }],
          shapes: { up: [{ of: "lower-0", value: 20 }] }, cues: [{ shape: "up", begin: 0, end: 1 }],
        },
      },
    }])));
    const of = (path: string) => statements.find(({ address }): boolean => address.path.join("/") === path)!;
    const [first, last]: readonly number[] = [of("series/first").from, of("series/last").from];
    assert.equal(of("series/active/axis0").from, first, `${label} ${inner}`);
    assert.deepEqual([of("series/active/axis1").from, of("series/active/axis1").to], [first, last], `${label} ${inner}`);
  }
});

test("intervals share their parent's clock when the child names its own start and end", (): void => {
  const report: AutoMovieGeometryRigReadingOperations.IReadingReport = AutoMovieGeometryRigReadingOperations.openReport("tracks");
  const staging: IAutoMovieStaging = stageSixLegged([{
    type: "group", id: "series",
    statements: [
      { type: "instant", id: "first", at: { type: "second", second: 0 } },
      { type: "group", id: "active", statements: [
        { type: "instant", id: "first", at: { type: "second", second: 0.2 } },
        { type: "instant", id: "last", at: { type: "second", second: 0.8 } },
      ] },
    ],
    tracks: {
      body: "walker", from: "first", end: "last", into: "active", prefix: "axis", ramp: 0,
      source: {
        type: "intervals", change: 0.1, owns: [{ of: "upper-0", value: 10 }],
        shapes: { up: [{ of: "lower-0", value: 20 }] }, cues: [{ shape: "up", begin: 0, end: 1 }],
      },
    },
  }]);
  const series: IAutoMovieStagingStatement = coordinateTracks(staging, report).statements[0]!;
  assert.deepEqual(report.errors, []);
  assert.ok(series.type === "group");
  const [, last, active]: IAutoMovieStagingGroup["statements"] = series.statements;
  assert.ok(last?.type === "instant" && active?.type === "group");
  assert.deepEqual(last.bounds?.[0]?.after, { type: "instant", id: "first" });
  const [, , owned, added]: IAutoMovieStagingGroup["statements"] = active.statements;
  assert.ok(owned?.type === "keys" && added?.type === "addition" && added.law.type === "keys");
  for (const { at } of [...owned.keys, ...added.law.curve.keys])
    assert.ok(at.type === "instant" && at.id === "../first");
  assert.deepEqual(added.during, {
    type: "interval", from: { type: "instant", id: "../first" }, to: { type: "instant", id: "../last" },
  });
});

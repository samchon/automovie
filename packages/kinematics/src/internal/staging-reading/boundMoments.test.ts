import type {
  IAutoMovieResolvedBody,
  IAutoMovieResolvedMoment,
  IAutoMovieResolvedStatement,
  IAutoMovieStagingAddress,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IReading } from "./IReading";
import type { IReadingEntry } from "./IReadingEntry";
import type { IReadingScope } from "./IReadingScope";
import { boundMoments } from "./boundMoments";

function countedAddress(
  path: readonly string[],
  passes: readonly number[],
  counter: { reads: number },
): IAutoMovieStagingAddress {
  const countedPath: string[] = [];
  for (let i: number = 0; i < path.length; ++i) {
    const val: string = path[i]!;
    Object.defineProperty(countedPath, i, {
      enumerable: true,
      get: () => {
        ++counter.reads;
        return val;
      },
    });
  }
  const countedPasses: number[] = [];
  for (let i: number = 0; i < passes.length; ++i) {
    const val: number = passes[i]!;
    Object.defineProperty(countedPasses, i, {
      enumerable: true,
      get: () => {
        ++counter.reads;
        return val;
      },
    });
  }
  return { path: countedPath, passes: countedPasses };
}

function runBoundMomentsTrie(count: number): {
  readonly reads: number;
  readonly endBoundedMoments: ReadonlySet<number>;
} {
  const counter = { reads: 0 };
  const emptyScope: IReadingScope = {
    parent: null,
    holder: null,
    label: null,
    entries: new Map(),
    cycle: null,
    pass: 0,
  };
  const entries: IReadingEntry[] = [];
  const moments: IAutoMovieResolvedMoment[] = [
    { statement: null, side: "begin", second: 0, between: null, shift: 0 },
    { statement: null, side: "end", second: 10, between: null, shift: 0 },
  ];

  // Add `count` open cycles with disjoint fixed-depth prefixes.
  for (let i: number = 0; i < count; ++i) {
    const addr: IAutoMovieStagingAddress = {
      path: ["root", `group_${i}`, "cycle"],
      passes: [0],
    };
    entries.push({
      node: {
        type: "cycle",
        id: "cycle",
        from: { type: "instant", id: "start" },
        until: { type: "instant", id: "end" },
        period: 1,
        statements: [],
      } as unknown as IReadingEntry["node"],
      segments: ["statements", i],
      address: addr,
      scope: emptyScope,
      phase: 0,
      symmetries: [],
      number: -1,
      moment: -1,
      inside: [],
      open: true,
      cycle: null,
    });
  }

  // Add `count` moments: half matching an open cycle (pass 1 -> unsure), half unmatched.
  for (let i: number = 0; i < count; ++i) {
    const matched: boolean = i % 2 === 0;
    const addr: IAutoMovieStagingAddress = matched
      ? countedAddress(["root", `group_${i}`, "cycle", "step"], [0, 1], counter)
      : countedAddress(["other", `nomatch_${i}`, "leaf"], [0, 1], counter);
    moments.push({
      statement: addr,
      side: "at",
      second: null,
      between: null,
      shift: 0,
    });
  }

  const reading: IReading = {
    staging: {
      type: "staging",
      id: "trie-guard",
      end: { type: "instant", id: "end" },
      tolerance: { distance: 1e-3, angle: 0.1, time: 1e-3 },
      gravity: { x: 0, y: -9.81, z: 0 },
      bodies: [],
      statements: [],
    } as unknown as IReading["staging"],
    report: { findings: [], paths: new Map() } as unknown as IReading["report"],
    bodies: new Map(),
    rigs: [],
    layouts: new Map(),
    rests: new Map(),
    ordinals: new Map(),
    usedValues: new Set(),
    top: emptyScope,
    entries,
    numbered: [],
    manners: [],
    moments,
    durations: [],
    tracks: [],
    approaches: [],
    derived: new Map(),
    bases: new Map(),
    named: new Map(),
    decisions: { moments: new Map(), choices: new Map(), counts: new Map() } as unknown as IReading["decisions"],
    order: null,
    open: [],
    closed: false,
  };
  const bodies: readonly IAutoMovieResolvedBody[] = [];
  const statements: readonly IAutoMovieResolvedStatement[] = [];
  boundMoments(reading, bodies, statements, 1);

  const endBoundedMoments: Set<number> = new Set();
  for (const d of reading.durations) {
    if (d.to === 1 && d.from >= 2) endBoundedMoments.add(d.from);
  }
  return { reads: counter.reads, endBoundedMoments };
}

describe("boundMoments open-cycle trie complexity guard", (): void => {
  test("scales linearly across 32 vs 64 disjoint open cycles and matches prefix oracle", (): void => {
    const r32 = runBoundMomentsTrie(32);
    const r64 = runBoundMomentsTrie(64);

    // Exact prefix oracle: even indices (matched open cycle with pass 1 > 0) are unsure -> NOT bounded by end (1);
    // odd indices (unmatched) ARE bounded by end (1).
    for (let i: number = 0; i < 32; ++i) {
      const momentIdx: number = 2 + i;
      assert.equal(r32.endBoundedMoments.has(momentIdx), i % 2 === 1, `oracle mismatch at i=${i}`);
    }
    for (let i: number = 0; i < 64; ++i) {
      const momentIdx: number = 2 + i;
      assert.equal(r64.endBoundedMoments.has(momentIdx), i % 2 === 1, `oracle mismatch at i=${i}`);
    }

    // Trie lookup must scale linearly with count (O(N * depth)), never quadratically (4x).
    assert.ok(r32.reads > 0);
    assert.ok(
      r64.reads <= 2 * r32.reads + 16,
      `open-cycle trie regressed to super-linear: reads(32)=${r32.reads}, reads(64)=${r64.reads}`,
    );
  });

  test("zero-offset duration to start ties an arrival moment to start without adding a tolerance.time gap", (): void => {
    const emptyScope: IReadingScope = {
      parent: null,
      holder: null,
      label: null,
      entries: new Map(),
      cycle: null,
      pass: 0,
    };
    const moments: IAutoMovieResolvedMoment[] = [
      { statement: null, side: "begin", second: 0, between: null, shift: 0 },
      { statement: null, side: "end", second: 10, between: null, shift: 0 },
      { statement: { path: ["start"], passes: [] }, side: "at", second: 0, between: null, shift: 0 },
      { statement: { path: ["act"], passes: [] }, side: "begin", second: null, between: null, shift: 0 },
      { statement: { path: ["act"], passes: [] }, side: "end", second: null, between: null, shift: 0 },
    ];
    const reading: IReading = {
      staging: {
        type: "staging",
        id: "zero-tie",
        end: { type: "instant", id: "end" },
        tolerance: { distance: 1e-3, angle: 0.1, time: 1e-3 },
        gravity: { x: 0, y: -9.81, z: 0 },
        bodies: [],
        statements: [],
      } as unknown as IReading["staging"],
      report: { findings: [], paths: new Map() } as unknown as IReading["report"],
      bodies: new Map(),
      rigs: [],
      layouts: new Map(),
      rests: new Map(),
      ordinals: new Map(),
      usedValues: new Set(),
      top: emptyScope,
      entries: [
        {
          node: {
            type: "goal",
            id: "act",
            when: { type: "moment", at: { type: "instant", id: "begin" } },
            aim: {
              type: "frame",
              frame: { type: "body", body: "mover", frame: null },
              in: { type: "world" },
            },
          } as unknown as IReadingEntry["node"],
          segments: ["statements", 0],
          address: { path: ["act"], passes: [] },
          scope: emptyScope,
          phase: 0,
          symmetries: [],
          number: 0,
          moment: -1,
          inside: [],
          open: false,
          cycle: null,
        },
      ],
      numbered: [],
      manners: [],
      moments,
      durations: [
        { from: 2, to: 3, least: 0, most: 0, prefers: null, statement: null, limit: null },
      ],
      tracks: [],
      approaches: [],
      derived: new Map(),
      bases: new Map(),
      named: new Map(),
      decisions: { moments: new Map(), choices: new Map(), counts: new Map() } as unknown as IReading["decisions"],
      order: null,
      open: [],
      closed: false,
    };
    const bodies: readonly IAutoMovieResolvedBody[] = [
      { id: "mover", from: 0, to: 1 } as unknown as IAutoMovieResolvedBody,
    ];
    const statements: readonly IAutoMovieResolvedStatement[] = [
      { from: 3, to: 4 } as unknown as IAutoMovieResolvedStatement,
    ];
    boundMoments(reading, bodies, statements, 1);

    const arrivalGaps = reading.durations.filter(
      (d) => d.from === 0 && d.to === 3 && d.least > 0,
    );
    assert.equal(arrivalGaps.length, 0);
    const untied: IReading = { ...reading, durations: [] };
    boundMoments(untied, bodies, statements, 1);
    assert.deepEqual(untied.durations.filter(({ from, to, least }) =>
      from === 0 && to === 3 && least > 0).map(({ least }) => least), [1e-3]);
  });

  test("RD13: boundMoments indexes limited bodies by id instead of scanning all limited bodies per entry", (): void => {
    const emptyScope: IReadingScope = {
      parent: null,
      holder: null,
      label: null,
      entries: new Map(),
      cycle: null,
      pass: 0,
    };
    const count: number = 32;
    const moments: IAutoMovieResolvedMoment[] = [
      { statement: null, side: "begin", second: 0, between: null, shift: 0 },
      { statement: null, side: "end", second: 10, between: null, shift: 0 },
      { statement: null, side: "at", second: 1, between: null, shift: 0 },
      { statement: null, side: "at", second: 9, between: null, shift: 0 },
      { statement: null, side: "at", second: 2, between: null, shift: 0 },
      { statement: null, side: "at", second: 8, between: null, shift: 0 },
    ];
    let limitedIdReads: number = 0;
    const bodies: readonly IAutoMovieResolvedBody[] = Array.from({ length: count }, (_, i) => ({
      get id(): string {
        ++limitedIdReads;
        return `body_${i}`;
      },
      from: 2,
      to: 3,
    } as unknown as IAutoMovieResolvedBody));
    const entries: IReadingEntry[] = Array.from({ length: count }, (_, i) => ({
      node: {
        type: "goal",
        id: `g_${i}`,
        when: { type: "moment", at: { type: "instant", id: "end" } },
        approach: { from: { type: "instant", id: "start" } },
        aim: {
          type: "frame",
          frame: { type: "body", body: `body_${i}`, frame: null },
          in: { type: "world" },
        },
      } as unknown as IReadingEntry["node"],
      segments: ["statements", i],
      address: { path: [`g_${i}`], passes: [] },
      scope: emptyScope,
      phase: 0,
      symmetries: [],
      number: i,
      moment: -1,
      inside: [],
      open: false,
      cycle: null,
    }));
    const statements: readonly IAutoMovieResolvedStatement[] = Array.from({ length: count }, () => ({
      from: 4,
      to: 5,
    } as unknown as IAutoMovieResolvedStatement));
    const reading: IReading = {
      staging: {
        type: "staging",
        id: "limited-index",
        end: { type: "instant", id: "end" },
        tolerance: { distance: 1e-3, angle: 0.1, time: 1e-3 },
        gravity: { x: 0, y: -9.81, z: 0 },
        bodies: [],
        statements: [],
      } as unknown as IReading["staging"],
      report: { findings: [], paths: new Map() } as unknown as IReading["report"],
      bodies: new Map(),
      rigs: [],
      layouts: new Map(),
      rests: new Map(),
      ordinals: new Map(),
      usedValues: new Set(),
      top: emptyScope,
      entries,
      numbered: [],
      manners: [],
      moments,
      durations: [],
      tracks: [],
      approaches: [],
      derived: new Map(),
      bases: new Map(),
      named: new Map(),
      decisions: { moments: new Map(), choices: new Map(), counts: new Map() } as unknown as IReading["decisions"],
      order: null,
      open: [],
      closed: false,
    };
    boundMoments(reading, bodies, statements, 1);
    // Each body id is indexed once (32 reads) instead of 32*32=1024 reads across entries.
    assert.ok(limitedIdReads <= count * 2, `expected O(B) limited id reads, got ${limitedIdReads}`);
    // Each of the 32 entries emits both body.from(2)->from(4) and to(5)->body.to(3) bounds.
    const bodyBounds = reading.durations.filter((d) => (d.from === 2 && d.to === 4) || (d.from === 5 && d.to === 3));
    assert.equal(bodyBounds.length, count * 2);
  });
});

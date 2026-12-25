import { AutoMovieGeometryMotionSampling } from "@automovie/geometry";
import type {
  IAutoMovieResolvedFrameDerived,
  IAutoMovieResolvedReads,
  IAutoMovieStagedBody,
  IAutoMovieStagedCurve,
  IAutoMovieStagedMotion,
  IAutoMovieStaging,
} from "@automovie/interface";
import {
  AutoMoviePhysicsClearancePreparing,
  AutoMoviePhysicsClearanceReading,
} from "@automovie/physics";
import assert from "node:assert/strict";
import { describe, test, vi } from "vitest";

import { AutoMovieKinematicsStagingReading } from "../../services/AutoMovieKinematicsStagingReading";
import { samplePlaced } from "../clearance-measuring/samplePlaced";
import { spansBelow } from "../clearance-measuring/spansBelow";
import { findFirst } from "../condition-judging/findFirst";
import type { IJudgedLeaf } from "../condition-judging/IJudgedLeaf";
import type { IJudgedWindow } from "../condition-judging/IJudgedWindow";
import type { ILeafPart } from "../condition-judging/ILeafPart";
import { findFirstTouch } from "../contact-resting/findFirstTouch";
import { cutCurve } from "../curve-writing/cutCurve";
import { fitCurve } from "../curve-writing/fitCurve";
import { unitAttitude } from "../least-work/unitAttitude";
import { runRounds } from "../leg-solving/runRounds";
import { multiplyPieces } from "../motion-addition/multiplyPieces";
import { sumPieces } from "../motion-addition/sumPieces";
import { MOST_PIECES } from "../path-playing/MOST_PIECES";
import { joinTiming } from "../path-timing/joinTiming";
import { pairRows } from "../pose-solve/pairRows";
import { checkCurve } from "../staged-motion/checkCurve";
import { checkFrame } from "../staged-motion/checkFrame";
import { openRings } from "../staged-motion/openRings";
import type { IMeasuringScene } from "../statement-measuring/IMeasuringScene";
import { readSolids } from "../statement-measuring/readSolids";
import type { IAskedPair } from "../staging-reporting/IAskedPair";
import type { IPlacedUnits } from "../staging-reporting/IPlacedUnits";
import { walkRolling } from "../surface-rolling/walkRolling";
import { rankTargets } from "../target-solving/rankTargets";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { momentAt } from "../test/trial/momentAt";

describe("Round 2 audit correctness and complexity guards", (): void => {
  test("samplePlaced hits exact 3*F under binary64 rounding, finds both dips after plateau, and deduplicates knot evaluations", (): void => {
    const F: number = AutoMovieGeometryMotionSampling.FRAME_STEP;
    const h: number = F / 4;
    const prepared = AutoMoviePhysicsClearancePreparing.prepare({
      links: [0, 1].map((i) => ({
        parent: -1,
        line: null,
        solids: [
          {
            kind: "sphere" as const,
            id: `s${i}`,
            material: "rubber",
            radius: 1 / 16,
            transform: {
              position: { x: 0, y: 0, z: 0 },
              rotation: { x: 0, y: 0, z: 0, w: 1 },
            },
          },
        ],
      })),
    });
    assert.equal(prepared.success, true);
    const pair: IAskedPair = {
      a: 0,
      b: 1,
      law: {
        type: "clear",
        isFirstInside: false,
        gap: 1 / 32,
        slack: 0,
        statement: -1,
        away: true,
        yields: null,
      },
    };
    const t0: number = 0.09999999999999999;
    const [filmHit] = samplePlaced(
      {
        bodies: prepared.value,
        knots: new Float64Array(0),
        slots: [0, 1],
        missing: [null, null],
        maxSpeed: () => Infinity,
        place: (second, out) => {
          out.fill(0);
          out[6] = 1;
          const d: number = Math.abs(second - 3 * F) < 1e-12 ? 0.01 : 0.1;
          out[8] = 2 * (1 / 16) + d;
          out[13] = 1;
        },
      },
      [pair],
      ({ law }) => law.gap,
      { start: t0, end: 0.15 },
    );
    assert.ok(filmHit !== undefined && filmHit.seconds.includes(3 * F));
    assert.ok(spansBelow(filmHit, 1 / 32).length >= 1);

    // Plateau followed by two 1-Lipschitz dips at 4h and 5.5h: both must be detected.
    const g: number = 1 / 32;
    const [twoDips] = samplePlaced(
      {
        bodies: prepared.value,
        knots: Float64Array.of(2.5 * h),
        slots: [0, 1],
        missing: [null, null],
        maxSpeed: (u) => (u === 1 ? 1 : 0),
        place: (t, out) => {
          out.fill(0);
          out[6] = 1;
          const d: number = Math.min(
            g + Math.min(0.001, Math.max(0, t - 2.5 * h)),
            g - 0.002 + Math.abs(t - 4 * h),
            g - 0.002 + Math.abs(t - 5.5 * h),
          );
          out[8] = 2 * (1 / 16) + d;
          out[13] = 1;
        },
      },
      [pair],
      ({ law }) => law.gap,
      { start: 0.5 * h, end: 6.5 * h },
    );
    assert.ok(twoDips !== undefined);
    assert.equal(spansBelow(twoDips, g).length, 2, "must detect both 4h and 5.5h dips separately");

    // Constant clear pair across K contiguous knots: each distinct scheduled time placed once.
    const seen = new Map<number, number>();
    const placed: IPlacedUnits = {
      bodies: prepared.value,
      knots: Float64Array.of(0.2, 0.4, 0.6, 0.8),
      slots: [0, 1],
      missing: [null, null],
      maxSpeed: (u) => (u === 1 ? 1 : 0),
      place: (t, out) => {
        seen.set(t, (seen.get(t) ?? 0) + 1);
        out.fill(0);
        out[6] = 1;
        out[8] = 2 * (1 / 16) + 1;
        out[13] = 1;
      },
    };
    samplePlaced(placed, [pair], ({ law }) => law.gap, { start: 0, end: 1 });
    for (const [t, count] of seen)
      assert.equal(count, 1, `duplicate placement at t=${t}`);
  });

  test("checkCurve and unitAttitude catch interior zero at t=0.125 and reject nonfinite coefficients", (): void => {
    const zeroAtEighth: IAutoMovieStagedCurve = {
      kind: "attitude",
      width: 4,
      times: Float64Array.of(0, 1),
      coefficients: Float64Array.of(
        0, -22 / 49, 191 / 49, -120 / 49,
        0, 0, 0, 0,
        0, 0, 0, 0,
        1, 0, -73, 72,
      ),
    };
    const damages: unknown[] = [];
    checkCurve(zeroAtEighth, ["curves", 0], (seg, val) => damages.push({ seg, val }));
    assert.ok(damages.length > 0, "checkCurve must reject zero-norm interior at t=0.125");

    const repaired: IAutoMovieStagedCurve = unitAttitude(zeroAtEighth);
    assert.ok(repaired.times.length - 1 <= 256, "subdivision leaves <= 256");
    const afterDamages: unknown[] = [];
    checkCurve(repaired, ["curves", 0], (seg, val) => afterDamages.push({ seg, val }));
    assert.equal(afterDamages.length, 0, "repaired curve must pass checkCurve");
    assert.equal(unitAttitude(repaired), repaired, "unitAttitude must be idempotent");

    const nanScalar: IAutoMovieStagedCurve = {
      kind: "scalar",
      width: 1,
      times: Float64Array.of(0, 1),
      coefficients: Float64Array.of(0, Number.NaN, 0, 0),
    };
    const nanDamages: (readonly (string | number)[])[] = [];
    checkCurve(nanScalar, ["curves", 0], (seg) => nanDamages.push(seg));
    assert.deepEqual(nanDamages[0], ["curves", 0, "coefficients", 1]);
  });

  test("findFirst catches interior zero on first terminal leaf and scales linearly with resolution", (): void => {
    const m = (t: number): number =>
      Math.min(0.75, 96 * Math.abs(t - (1 + 1 / 128)), 96 * Math.abs(t - 1.75));
    const leaf: IJudgedLeaf = {
      measure: 0,
      unit: "m",
      tolerance: 1,
      cost: 1,
      follows: false,
      ask: () => [],
      enclose: (start, end): ILeafPart => {
        const a: number = m(start);
        const b: number = m(end);
        let least: number = Math.min(a, b);
        for (const z of [1 + 1 / 128, 1.75])
          if (start <= z && z <= end) least = 0;
        return {
          interval: { start, end },
          miss: { first: a, last: b, least, most: 0.75 },
          by: "proof",
          missing: null,
          value: null,
        };
      },
    };
    const windows: readonly IJudgedWindow[] = [
      { interval: { start: 0, end: 1 }, miss: { first: 1.5, last: 1.5, least: 1.5, most: 1.5 }, parts: [null] },
      { interval: { start: 1, end: 2 }, miss: { first: 0.75, last: 0.75, least: 0, most: 0.75 }, parts: [null] },
    ];
    const hit: number | null = findFirst(windows, [leaf], (p) => p[0]!.miss, 1 / 64);
    assert.ok(hit !== null && hit >= 1 && hit <= 1 + 1 / 128, `expected hit in [1, 1+1/128], got ${hit}`);

    for (const [shortest, expected] of [[1 / 64, 127], [1 / 512, 1023]] as const) {
      let calls: number = 0;
      const constLeaf: IJudgedLeaf = {
        ...leaf,
        enclose: (start, end) => {
          ++calls;
          return {
            interval: { start, end },
            miss: { first: 0.75, last: 0.75, least: 0, most: 0.75 },
            by: "proof",
            missing: null,
            value: null,
          };
        },
      };
      assert.equal(findFirst(windows, [constLeaf], (p) => p[0]!.miss, shortest), 1);
      assert.equal(calls, expected);
    }
  });

  test("findFirstTouch, walkRolling, and cycle reading terminate safely on ULP and huge pass inputs", (): void => {
    let gapCalls: number = 0;
    const touch = findFirstTouch({
      low: 1,
      from: 1 + Number.EPSILON,
      tolerance: { time: 1e-18, distance: 1e-6 },
      gapAt: () => {
        if (++gapCalls > 4) throw new Error("findFirstTouch nonprogress");
        return -0.1;
      },
    });
    assert.deepEqual(touch, { second: 1, isOpen: true });

    let looks: number = 0;
    const walked = walkRolling({
      rig: { coordinates: [] } as never,
      cuts: [1, 1 + Number.EPSILON],
      begin: Float64Array.of(0, 0, 0, 0, 0, 0, 1),
      slow: 1e-3,
      ready: false,
      look: () => {
        if (++looks > 8) throw new Error("walkRolling nonprogress");
        return {
          headings: [],
          values: new Float64Array(0),
          root: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
          stated: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
          reach: 0,
          move: () => Float64Array.of(0, 0, 0, 1e15, 0, 0, 0),
        };
      },
    });
    assert.notEqual(typeof walked, "string");

    const hugeCycle: IAutoMovieStaging = {
      ...TRIAL_SETTING,
      id: "huge-cycle",
      end: atMoment("end"),
      bodies: [],
      statements: [
        momentAt("begin", 0),
        momentAt("end", 1),
        {
          type: "cycle",
          id: "c",
          from: atMoment("begin"),
          period: { least: 1e-12 },
          until: { type: "passes", count: 4_294_967_296 },
          members: [{ phase: 0, statements: [] }],
        },
      ],
    };
    const read = AutoMovieKinematicsStagingReading.read({ staging: hugeCycle, rigs: {} });
    assert.equal(read.success, false);
    assert.ok(read.errors.some((e) => e.kind === "range"));
  });

  test("rankTargets stays O(N^2) with exact ranks on nested levels and shuffled order", (): void => {
    for (const n of [8, 16]) {
      let getterReads: number = 0;
      const statements: IAutoMovieResolvedReads["statements"] = Array.from(
        { length: n },
        (_, i) => ({
          ends: [],
          world: false,
          unknowns: [],
          may: [{ body: 0, root: false, coordinates: Int32Array.from({ length: i + 1 }, (__, c) => c) }],
          changes: new Int32Array(0),
          values: [],
          statements: new Int32Array(0),
          loose: new Int32Array(0),
          masses: new Int32Array(0),
          carried: new Int32Array(0),
        }),
      );
      const targets = Array.from({ length: 2 * n }, (_, idx) => {
        const level: number = idx < n ? idx : 2 * n - 1 - idx;
        const second: number = idx < n ? level : 2 * n - level;
        return {
          second,
          get statements(): readonly number[] {
            ++getterReads;
            return [level];
          },
        };
      });
      const ranks = rankTargets({ statements }, targets);
      assert.ok(getterReads <= 4 * n * n + 4 * n);
      for (let i: number = 0; i < n; ++i) {
        assert.equal(ranks[i], i);
        assert.equal(ranks[2 * n - 1 - i], i);
      }
    }
  });

  test("runRounds stops immediately on play #2 returning again", (): void => {
    let calls: number = 0;
    const res = runRounds({
      play: (best) => {
        ++calls;
        if (best === null)
          return {
            success: true,
            value: { score: [{ rank: 0, misses: [2] }], open: ["momentum"] },
          };
        return { success: true, value: { type: "again", timed: {} as never, state: {} as never } };
      },
      tell: () => undefined,
    });
    assert.equal(calls, 2);
    assert.equal(res.success && res.value.type, "again");
  });

  test("curve arithmetic handles ULP spans, MOST_PIECES refusal before unrolling, and 200k-piece cuts/joins", (): void => {
    const a: number = 1 + Number.EPSILON;
    const b: number = 1 + 2 * Number.EPSILON;
    const base: IAutoMovieStagedCurve = {
      kind: "scalar",
      width: 1,
      times: Float64Array.of(0, a, b, 2),
      coefficients: Float64Array.of(0, 0, 0, 0, 7, 0, 0, 0, 9, 0, 0, 0),
    };
    const zero: IAutoMovieStagedCurve = {
      kind: "scalar",
      width: 1,
      times: Float64Array.of(0, 2),
      coefficients: Float64Array.of(0, 0, 0, 0),
    };
    const summed = sumPieces([base, zero], [a, b]);
    assert.equal(summed.coefficients[4], 7);
    assert.equal(summed.coefficients[8], 9);

    const repeated: IAutoMovieStagedCurve = {
      kind: "scalar",
      width: 1,
      times: Float64Array.of(0, 1),
      coefficients: Float64Array.of(0, 1, 0, 0),
      repeats: { count: MOST_PIECES + 1, rise: Float64Array.of(0) },
    };
    const ramp: IAutoMovieStagedCurve = {
      kind: "scalar",
      width: 1,
      times: Float64Array.of(0, MOST_PIECES + 1),
      coefficients: Float64Array.of(0, 1, 0, 0),
    };
    assert.equal(multiplyPieces(repeated, ramp, 1e-3), MOST_PIECES + 1);

    const findings: unknown[] = [];
    const fitted = fitCurve({
      kind: "scalar",
      seconds: [a, b],
      read: (s) => ({
        success: true,
        value: { values: Float64Array.of(s === a ? 0 : 10), rates: Float64Array.of(0) },
      }),
      tolerance: 0.01,
      name: "ulp-jump",
      tell: (f) => findings.push(f),
    });
    assert.equal(fitted.success, true);
    assert.equal(findings.length, 1);
    assert.ok(fitted.value.times[0]! < fitted.value.times[1]!);

    const bigN: number = 200_000;
    const bigTimes: Float64Array = new Float64Array(bigN + 1);
    const bigCoeffs: Float64Array = new Float64Array(4 * bigN);
    for (let i: number = 0; i <= bigN; ++i) bigTimes[i] = i;
    const cut = cutCurve(
      { kind: "scalar", width: 1, times: bigTimes, coefficients: bigCoeffs },
      0.5,
      bigN - 0.5,
    );
    assert.equal(cut.times.length, bigN + 1);
    const joined = joinTiming(
      [{ times: Array.from(bigTimes), coefficients: Array.from(bigCoeffs) }],
      [],
      null,
      null,
      null,
    );
    assert.equal(joined.progress.times.length, bigN + 1);
  });

  test("openRings slices only overlapping cycle interval and checkFrame catches cyclic derived frames", (): void => {
    const emptyRig = (id: string): IAutoMovieStagedBody["rig"] => ({
      digest: id,
      links: [{ id: "root", parent: -1, joint: -1, first: 0, count: 0, last: 0 }],
      coordinates: [],
      sites: [],
      shares: [],
      couplings: [],
      ends: [],
      carriers: [],
      symmetries: [],
      mass: null,
      rig: { type: "rig", id, links: [{ id: "root", mass: null, solids: [] }] },
    });
    const bodies: readonly IAutoMovieStagedBody[] = [
      {
        id: "b0",
        rig: emptyRig("b0"),
        exists: [{ start: 0, end: 2 }],
        loose: [],
        coordinates: new Int32Array(0),
        still: new Float64Array(0),
        placements: [
          { type: "free", interval: { start: 0, end: 1 }, place: 0, attitude: 1 },
          { type: "held", interval: { start: 1, end: 2 }, place: 0, attitude: 1, relation: 0, body: 1, link: 0 },
        ],
      },
      {
        id: "b1",
        rig: emptyRig("b1"),
        exists: [{ start: 0, end: 2 }],
        loose: [],
        coordinates: new Int32Array(0),
        still: new Float64Array(0),
        placements: [
          { type: "held", interval: { start: 0, end: 2 }, place: 0, attitude: 1, relation: 1, body: 0, link: 0 },
        ],
      },
    ];
    const reports: unknown[] = [];
    const opened = openRings({ start: 0, end: 2 }, bodies, (f) => reports.push(f));
    assert.equal(reports.length, 1);
    assert.equal(opened[1]!.placements.length, 2);
    assert.equal(opened[1]!.placements[0]!.type, "held");
    assert.deepEqual(opened[1]!.placements[0]!.interval, { start: 0, end: 1 });
    assert.equal(opened[1]!.placements[1]!.type, "free");
    assert.deepEqual(opened[1]!.placements[1]!.interval, { start: 1, end: 2 });

    const cyclic: IAutoMovieResolvedFrameDerived = {
      type: "derived",
      rule: { type: "offset", from: { type: "world" }, by: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
      of: [],
      bodies: new Int32Array(0),
      statements: new Int32Array(0),
      moment: -1,
    };
    (cyclic.of as IAutoMovieResolvedFrameDerived[]).push(cyclic);
    const frameDamages: unknown[] = [];
    checkFrame(
      { bodies: [], instants: [] } as unknown as IAutoMovieStagedMotion,
      cyclic,
      ["relations", 0, "a"],
      (seg) => frameDamages.push(seg),
    );
    assert.ok(frameDamages.length > 0, "checkFrame must reject cyclic derived frame without stack overflow");
  });

  test("pairRows batches exact bounded buckets once, discards distant inexact kept bounds before Jacobians, and preserves missing-pose findings", (): void => {
    const sphere = (id: string) => ({
      parent: -1,
      line: null,
      solids: [
        {
          kind: "sphere" as const,
          id,
          material: "rubber",
          radius: 0.1,
          transform: {
            position: { x: 0, y: 0, z: 0 },
            rotation: { x: 0, y: 0, z: 0, w: 1 },
          },
        },
      ],
    });
    const prepared = AutoMoviePhysicsClearancePreparing.prepare({
      links: [sphere("s0"), sphere("s1"), sphere("s2"), sphere("s3")],
    });
    assert.equal(prepared.success, true);
    const frameAt = (x: number): Float64Array => Float64Array.of(x, 0, 0, 0, 0, 0, 1);
    const zeroDeriv: Float64Array = new Float64Array(36);
    let moveAccesses: number = 0;
    const makeLinkMap = (): Map<number, Float64Array> =>
      ({
        get(link: number): Float64Array | undefined {
          ++moveAccesses;
          return link === 0 ? zeroDeriv : undefined;
        },
      }) as unknown as Map<number, Float64Array>;
    const scene: IMeasuringScene = {
      pose: {
        bodies: [0, 1, 2].map((body) => ({
          body,
          root: { position: { x: body === 2 ? 50 : body, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
          values: new Float64Array(0),
          velocity: { linear: { x: 0, y: 0, z: 0 }, angular: { x: 0, y: 0, z: 0 } },
          rates: new Float64Array(0),
        })),
      },
      placing: {
        bodies: [0, 1, 2].map((body) => ({
          id: `b${body}`,
          fixed: false,
          start: null,
          from: 0,
          to: 1,
          rig: {
            digest: `b${body}`,
            links: [{ id: "root", parent: -1, joint: -1, first: 0, count: 0, last: 0 }],
            coordinates: [],
            sites: [],
            shares: [],
            couplings: [],
            ends: [],
            carriers: [],
            symmetries: [],
            mass: null,
            rig: { type: "rig", id: `b${body}`, links: [{ id: "root", mass: null, solids: [] }] },
          },
        })),
        relations: [],
        links: [
          { frames: frameAt(0), mass: null },
          { frames: frameAt(1), mass: null },
          { frames: frameAt(50), mass: null },
          undefined,
        ] as unknown as IMeasuringScene["placing"]["links"],
        loose: [],
        bases: null,
        kept: [],
        tolerance: 0.001,
      },
      moves: new Map([
        [0, makeLinkMap()],
        [1, makeLinkMap()],
        [2, makeLinkMap()],
      ]),
      columns: [{ body: 0, first: 0, freedoms: Int32Array.of(0) }],
      width: 1,
      kept: new Map(),
      solids: null,
    };

    const solids = {
      bodies: prepared.value,
      first: Int32Array.of(0, 1, 2, 3),
      slack: 0.05,
      pairs: [
        // Two bounded statements sharing directed pair (0, 1, gap 0.1).
        { pair: { type: "apart" as const, a: 0, b: 1, gap: 0.1 }, statement: 0, rank: 0 },
        { pair: { type: "apart" as const, a: 0, b: 1, gap: 0.1 }, statement: 1, rank: 0 },
        // Distant kept pair (0, 2, gap 0.1) at distance 49.8 >> gap + near.
        { pair: { type: "apart" as const, a: 0, b: 2, gap: 0.1 }, statement: null, rank: 0 },
        // Pair referencing missing body 3.
        { pair: { type: "apart" as const, a: 0, b: 3, gap: 0.1 }, statement: null, rank: 0 },
      ],
    };

    // 1. Distant inexact kept pair gets 0 moveFrameColumns / Jacobians while missing-pose finding is preserved.
    moveAccesses = 0;
    const keptFindings: unknown[] = [];
    const keptGaps = readSolids(scene, solids, [2, 3], 0.2, keptFindings as never[]);
    assert.equal(keptGaps.length, 0, "distant inexact kept pair and missing pair produce no gaps");
    assert.equal(moveAccesses, 0, "distant inexact kept pair must trigger 0 moveFrameColumns/Jacobians");
    assert.equal(keptFindings.length, 1, "missing body finding must be preserved");

    // 2. Two exact bounded buckets sharing a pair trigger 1 physics batch and 1 Jacobian for that pair.
    const spy = vi.spyOn(AutoMoviePhysicsClearanceReading, "read");
    try {
      moveAccesses = 0;
      const asked = { least: 0.1, most: Infinity, leastRate: 0, mostRate: 0 };
      const problem = {
        props: {
          solids,
          staging: {
            staging: { tolerance: { distance: 0.001, angle: 0.1, time: 0.001 } },
            bodies: scene.placing.bodies,
            statements: [
              { statement: { type: "goal", id: "g0" }, rank: 0 },
              { statement: { type: "goal", id: "g1" }, rank: 0 },
            ],
          },
        },
        ground: {
          asks: new Map([
            [0, [{ type: "solids", asked, tolerance: 0.001 }]],
            [1, [{ type: "solids", asked, tolerance: 0.001 }]],
          ]),
        },
        statements: [0, 1],
        bodies: [{ reach: 0.1 }],
        freedoms: [{ body: 0, kind: "shift", axis: 0, coordinate: -1, scale: 1, step: 1, width: 1, cost: 1, habit: false }],
      };
      const prFindings: unknown[] = [];
      const rows = pairRows(problem as never, scene, prFindings as never[]);
      assert.equal(rows.length, 2, "both exact bounded statements receive their row");
      // 1 batch for both bounded statements (deduplicated to 1 unique pair) + 1 batch for kept pairs.
      assert.equal(spy.mock.calls.length, 2);
      assert.equal(spy.mock.calls[0]![0].pairs.length, 1, "shared directed pair deduplicated across statements");
      assert.equal(moveAccesses, 2, "exactly 1 Jacobian (2 endpoint link lookups) for the shared pair");
      assert.equal(prFindings.length, 1, "missing-pose finding preserved in pairRows");
    } finally {
      spy.mockRestore();
    }
  });
});

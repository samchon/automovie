import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
  IAutoMovieStagedCurve,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieKinematicsBaseLaying } from "../../services/AutoMovieKinematicsBaseLaying";
import { AutoMovieKinematicsRigAdmission } from "../../services/AutoMovieKinematicsRigAdmission";
import { AutoMovieKinematicsStatementReads } from "../../services/AutoMovieKinematicsStatementReads";
import { standCurve } from "../curve-writing/standCurve";
import { numberUnknowns } from "../staging-reading/numberUnknowns";
import { GROUND_RIG } from "../test/GROUND_RIG";
import { TWO_LEGGED_RIG } from "../test/TWO_LEGGED_RIG";
import { acceptStaged } from "../test/acceptStaged";
import { drawChain } from "../test/drawChain";
import { drawCurve } from "../test/drawCurve";
import { drawRig } from "../test/drawRig";
import { evaluateStagedCurve } from "../test/evaluateStagedCurve";
import { stageBases } from "../test/stageBases";
import { stateBodies } from "../test/stateBodies";
import { atMoment } from "../test/trial/atMoment";
import { meetAt } from "../test/trial/meetAt";
import { momentAt } from "../test/trial/momentAt";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { withTimed } from "../test/trial/withTimed";
import { watchHost } from "../test/watchHost";
import { weighLinks } from "../tree-sweep/weighLinks";
import { compareLooks } from "./compareLooks";
import { correctionTime } from "./correctionTime";
import { createContent } from "./createContent";
import { listBends } from "./listBends";
import { placedByDeclarations } from "./placedByDeclarations";
import { prepareCheck } from "./prepareCheck";
import { restedCoordinates } from "./restedCoordinates";
import { writeSurfaceContent } from "./writeSurfaceContent";

describe("Least-work Batch 5 optimization guards (W12, W19-W27, W29)", (): void => {
  test.each([128, 256])("W12: listBends only inspects curve knots inside the requested time window of %i", (count): void => {
    const knots: readonly number[] = Array.from({ length: count + 1 }, (_, i) => i);
    const raw: IAutoMovieStagedCurve = drawCurve(() => 0.7, "scalar", knots);
    let coeffReads: number = 0;
    const watched: IAutoMovieStagedCurve = {
      ...raw,
      coefficients: new Proxy(raw.coefficients, {
        get(target, key) {
          if (typeof key === "string" && /^[0-9]+$/.test(key)) ++coeffReads;
          const value = Reflect.get(target, key, target);
          return typeof value === "function" ? value.bind(target) : value;
        },
      }),
    };
    withTimed({
      ...TRIAL_SETTING,
      id: "window-bends",
      end: atMoment("end"),
      bodies: [placeBody("arm", drawChain("arm", [{ length: 1 }]), { place: TRIAL_ORIGIN })],
      statements: [momentAt("begin", 0), momentAt("end", count)],
    }, ({ staging }) => {
      const pieces: readonly IAutoMovieResolvedPieces[] = [{
        body: 0,
        interval: { start: 0, end: count },
        holder: -1,
        place: standCurve("place", [0, 0, 0], { start: 0, end: count }),
        attitude: standCurve("attitude", [0, 0, 0, 1], { start: 0, end: count }),
        coordinates: [watched],
        still: new Float64Array(1),
      }];
      const window: IAutoMovieMotionInterval = { start: 60, end: 64 };
      const bends = listBends({ staging, pieces }, numberUnknowns(staging), new Set([1]), window);
      assert.deepEqual(bends.map(({ second }) => second), [61, 62, 63]);
      assert.ok(bends.every(({ acceleration }) => acceleration > 0));
      assert.ok(coeffReads > 0);
      for (const b of bends) assert.ok(b.second > 60 && b.second < 64);
      // Window covers 3 interior knots (61, 62, 63) -> <= 120 coefficient reads;
      // scanning all 128 knots reads > 1500.
      assert.ok(coeffReads <= 120, `expected <= 120 coefficient reads for 4s window of ${count}s curve, got ${coeffReads}`);
    });
  });

  test.each([8, 16])("W19: prepareCheck reuses schedule-independent rig requirements across %i bodies", (count): void => {
    const { staging, seconds } = stateBodies({
      bodies: Array.from({ length: count }, (_, i) => ({
        rig: drawChain(`b-${i}`, [{ length: 0.3 }, { length: 0.2 }], {
          couplings: [{
            type: "table", id: "geared", leader: { of: "joint-1" }, follower: { of: "joint-2" },
            rows: [{ leader: -170, follower: -34 }, { leader: 0, follower: 0 }, { leader: 170, follower: 34 }],
          }, {
            type: "sum", id: "together", range: { least: -20, most: 20 },
            terms: [{ coordinate: { of: "joint-1" }, factor: 1 }, { coordinate: { of: "joint-2" }, factor: 1 }],
          }],
        }),
      })),
      statements: Array.from({ length: count }, (_, i) =>
        meetAt(`link-${i}`, spanOf(atMoment("start"), atMoment("last")), onBody(`b-${i}`), onBody(`b-${(i + 1) % count}`))),
      instants: { start: 0, last: 2 },
    });
    const reads = acceptStaged(AutoMovieKinematicsStatementReads.find({ staging }));
    const first = prepareCheck({
      staging,
      schedule: { seconds, phases: [], missed: [] },
      reads,
    });
    const nextSchedule = { seconds: seconds.map((time) => time === 2 ? 3 : time), phases: [], missed: [] };
    const second = prepareCheck({ staging, schedule: nextSchedule, reads }, first);
    assert.notEqual(second, first);
    assert.equal(second.rigs.length, first.rigs.length);
    const fresh = prepareCheck({ staging, schedule: nextSchedule, reads });
    const summarize = (check: typeof first) => check.rigs.map((rig) =>
      rig.map(({ requirement: { of, interval } }) => ({ of, interval })));
    for (const rig of second.rigs)
      assert.deepEqual(rig.flatMap(({ requirement: { of } }) =>
        of.type === "limit" && of.part === "together" ? [of.limit.value] : []), [-20, 20]);
    assert.deepEqual(summarize(second), summarize(fresh));
    const tables = (check: typeof first) => check.rigs.flatMap((rig) =>
      rig.flatMap(({ requirement }) =>
        requirement.of.type === "limit" && requirement.of.field === "rows" ? [requirement] : []));
    const prior = tables(first);
    const reused = tables(second);
    assert.equal(prior.length, count);
    assert.equal(reused.length, count);
    for (const [i, row] of reused.entries()) {
      assert.equal(row.test, prior[i]!.test);
      assert.deepEqual(prior[i]!.interval, { start: 0, end: 2 });
      assert.deepEqual(row.interval, { start: 0, end: 3 });
    }
    const links = second.statements.filter((_, i) => staging.statements[i]!.statement.type === "relation");
    assert.equal(links.length, count);
    for (const link of links) assert.deepEqual(link?.interval, { start: 0, end: 3 });
    // Statement ground/plain/bodies arrays are reused directly when only schedule changes.
    for (let i: number = 0; i < first.statements.length; ++i) {
      if (first.statements[i] && second.statements[i]) {
        assert.equal(second.statements[i]!.bodies, first.statements[i]!.bodies);
        assert.equal(second.statements[i]!.ground, first.statements[i]!.ground);
        assert.equal(second.statements[i]!.plain, first.statements[i]!.plain);
        assert.deepEqual(second.statements[i]!.interval, fresh.statements[i]!.interval);
      }
    }
  });

  test("W20: compareLooks indexes earliest change per body instead of scanning changed statements per query", (): void => {
    const bodyCount: number = 24;
    const { staging, seconds } = stateBodies({
      bodies: Array.from({ length: bodyCount }, (_, i) => ({
        rig: drawChain(`c-${i}`, [{ length: 0.2 }]),
      })),
      statements: Array.from({ length: bodyCount }, (_, i) =>
        meetAt(`rel-${i}`, spanOf(atMoment("mid"), atMoment("last")), onBody(`c-${i}`), onBody(`c-${(i + 1) % bodyCount}`)),
      ),
      instants: { start: 0, mid: 1, last: 2 },
    });
    const changed = {
      ...staging,
      statements: staging.statements.map((one) => one.statement.type === "relation"
        ? { ...one, statement: { ...one.statement, id: `${one.statement.id}-edited` } }
        : one),
    };
    const schedule = { seconds, phases: [], missed: [] };
    const nextSchedule = { seconds: Float64Array.from(seconds), phases: [], missed: [] };
    const likeness = compareLooks(
      { staging: changed, schedule: nextSchedule, pieces: [] },
      { staging, schedule, pieces: [] },
    );
    let checks: number = 0;
    const query = new Proxy([bodyCount - 1], {
      get(target, key, receiver) {
        if (typeof key === "string" && /^[0-9]+$/.test(key)) ++checks;
        return Reflect.get(target, key, receiver);
      },
    });
    assert.equal(likeness.until(query), 1);
    // O(|asked|) Map lookup reads query[0] once; scanning 24 changed statements reads query[0] 24 times.
    assert.ok(checks <= 3, `expected <= 3 asked-array reads, got ${checks}`);
  });

  test("W23: writeSurfaceContent canonicalizes closed polygon without creating 2n createContent rotations", (): void => {
    const n: number = 24;
    const outline = Array.from({ length: n }, (_, i) => ({
      x: AutoMovieGeometryMath.cos((2 * Math.PI * i) / n),
      z: AutoMovieGeometryMath.sin((2 * Math.PI * i) / n),
    }));
    const rig = acceptStaged(AutoMovieKinematicsRigAdmission.admit({
      rig: {
        ...drawChain("table", [{ length: 0.2 }]),
        sites: [{
          id: "top",
          on: { type: "link", id: "base", frame: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
          surface: { type: "patch", outline },
        }],
      },
    }));
    let leastCount: number = 0;
    const rawContent = createContent(1, { start: 0, end: 1 });
    const wrappedContent = {
      ...rawContent,
      least: (ways: readonly ((part: typeof rawContent) => void)[]): void => {
        leastCount = ways.length;
        rawContent.least(ways);
      },
    };
    const ok = writeSurfaceContent(
      wrappedContent,
      { hand: 1, side: { x: 0, y: 0, z: 0, w: 1 }, bodies: new Map() },
      rig,
      0,
    );
    assert.equal(ok, true);
    // Canonical minimal rotation passes <= 4 candidates (typically 1-2) instead of 2*n = 48.
    assert.ok(leastCount <= 4, `expected <= 4 rotation candidates for ${n}-gon, got ${leastCount}`);
  });

  test("W25: correctionTime indexes findings by statement and walks placements once", (): void => {
    const { staging, seconds } = stateBodies({
      bodies: [{ rig: drawChain("b", [{ length: 0.2 }]) }],
      statements: [],
      instants: { start: 0, last: 10 },
    });
    const rawFindings = Array.from({ length: 32 }, (_, i) => ({
      of: { type: "statement" as const, statement: { path: [`s-${i}`], passes: [] } },
      statement: i,
      bodies: Int32Array.of(0),
      interval: { start: 4, end: 5 },
      worst: 4.5,
      remains: { value: 0.1, unit: "m" as const },
      weight: 1,
      cells: { first: 0, weights: Float64Array.of(1) },
      reads: [],
    }));
    let findingReads: number = 0;
    const findings = new Proxy(rawFindings, {
      get(target, key, receiver) {
        if (typeof key === "string" && /^[0-9]+$/.test(key)) ++findingReads;
        return Reflect.get(target, key, receiver);
      },
    });
    const placed = new Map([[0, [{ unknown: 0, interval: { start: 0, end: 2 } }]]]);
    let placedGets: number = 0;
    const watchedPlaced = new Proxy(placed, {
      get(target, key) {
        if (key === "get") {
          return (k: number) => {
            ++placedGets;
            return target.get(k);
          };
        }
        const value = Reflect.get(target, key, target);
        return typeof value === "function" ? value.bind(target) : value;
      },
    });
    const open = {
      unknowns: new Set([0]),
      statements: new Set(Array.from({ length: 16 }, (_, i) => i)),
      findings: new Set<number>(),
    };
    const result = correctionTime(
      { staging, schedule: { seconds, phases: [], missed: [] } },
      { roots: Int32Array.of(0), owners: Int32Array.of(0), fades: new Map() } as never,
      watchedPlaced,
      { start: 4, end: 5 },
      findings,
      open,
      () => [3, 6],
    );
    assert.ok(result.start <= 4 && result.end >= 5);
    assert.equal(placedGets, 1, `expected 1 placed.get walk per unknown, got ${placedGets}`);
    // Indexed findings read once (~32); unindexed findings.some scans 16 * 2 * 32 = 1024.
    assert.ok(findingReads <= 128, `expected <= 128 finding reads, got ${findingReads}`);
  });

  test.each([12, 24])("W26: placedByDeclarations indexes allowing bases over %i bodies", (bodyCount): void => {
    const rig = drawChain("arm", [{ length: 0.2 }, { length: 0.2 }, { length: 0.2 }]);
    const { staging, schedule } = stageBases(
      Array.from({ length: bodyCount }, () => rig),
      Array.from({ length: bodyCount }, () => []),
      Array.from({ length: bodyCount }, (_, b) => [{
        body: b,
        from: 0,
        to: 2,
        keys: [[0, [{ of: "joint-1", value: 0 }]], [2, [{ of: "joint-1", value: 10 }]]] as const,
        correction: { by: [] },
      }, {
        body: b, from: 0.5, to: 1.5,
        keys: [[0.5, [{ of: "joint-2", value: 0 }]], [1.5, [{ of: "joint-2", value: 20 }]]] as const,
        correction: { by: [{ body: `body-${b}`, of: "joint-2" }] },
      }]).flat(),
      2,
    );
    const added: { body: number; part: number | null; interval: IAutoMovieMotionInterval }[] = [];
    const { value: { calls }, calls: lookups } = watchHost(Map.prototype, "get", () =>
      watchHost(Set.prototype, "has", () => placedByDeclarations({ staging, schedule }, (body, part, interval) => {
        added.push({ body, part, interval });
      })));
    assert.ok(added.length >= bodyCount * 2);
    assert.equal(calls.length, 8 * bodyCount);
    // Two body lookups and one allowing list while indexing, then
    // two body lookups and five coordinate queries for exclusions.
    assert.equal(lookups.length, 10 * bodyCount);
    const expected = Array.from({ length: bodyCount }, (_, body) => [0, 1, 2].flatMap((part) =>
      (part === 1 ? [[0, 0.5], [1.5, 2]] : [[0, 2]]).map(([start, end]) => ({ body, part, interval: { start, end } }))));
    assert.deepEqual(added, [
      ...expected.flat(),
      ...expected.flatMap((rows) => rows.filter(({ part }) => part !== 1)
        .map((row) => ({ ...row, interval: { start: 0.5, end: 1.5 } }))),
    ]);
  });

  test("W27: restedCoordinates computes slide travel in one pass over coordinates", (): void => {
    const rig = acceptStaged(AutoMovieKinematicsRigAdmission.admit({ rig: TWO_LEGGED_RIG }));
    const { masses } = weighLinks(rig);
    let coordReads: number = 0;
    const watchedCoords = new Proxy(rig.coordinates, {
      get(target, key, receiver) {
        if (typeof key === "string" && /^[0-9]+$/.test(key)) ++coordReads;
        return Reflect.get(target, key, receiver);
      },
    });
    restedCoordinates({ ...rig, coordinates: watchedCoords }, masses, 1e-3);
    // One pass over coordinates reads <= 3 * coordinates.length; links.map * coordinates.reduce reads > links * coords.
    assert.ok(
      coordReads <= 3 * rig.coordinates.length,
      `expected <= ${3 * rig.coordinates.length} coordinate reads, got ${coordReads}`,
    );
  });

  test.each([24, 48])("W29: layBases lays %i dependent roots without quadratic ready scans", (count): void => {
    const rig = drawRig([-1]);
    const stillRot = { x: 0, y: 0, z: 0, w: 1 };
    const place0 = { position: { x: 0, y: 0, z: 0 }, rotation: stillRot };
    const place1 = { position: { x: 0.1, y: 0, z: 0 }, rotation: stillRot };
    // Reverse dependency chain: body i's root is stated in body i+1's frame (worst case for front-to-back scan).
    const { staging, schedule } = stageBases(
      Array.from({ length: count }, (_, i) => ({ ...rig, id: `b-${i}` })),
      Array.from({ length: count }, () => []),
      Array.from({ length: count }, (_, i) => ({
        body: i,
        from: 0,
        to: 1,
        ramp: 0.1,
        keys: [],
        pace: { type: "keyed" as const },
        root: [[0, place0], [1, i === count - 1 ? place1 : place0]],
        ...(i < count - 1
          ? {
              in: {
                type: "fixed" as const,
                body: i + 1,
                link: 0,
                site: -1,
                transform: place0,
              },
            }
          : {}),
      })),
      1,
    );
    let bodyReads = 0;
    const bodies = new Proxy(staging.bodies, {
      get(target, key, receiver) {
        if (typeof key === "string" && /^[0-9]+$/.test(key)) ++bodyReads;
        return Reflect.get(target, key, receiver);
      },
    });
    const { value: { value: laid, calls }, calls: pending } = watchHost(Map.prototype, "has", () =>
      watchHost(Set.prototype, "has", () => AutoMovieKinematicsBaseLaying.lay({
        staging: { ...staging, bodies },
        schedule,
        carried: [],
      })));
    assert.ok(laid.success, laid.success ? "" : JSON.stringify(laid.errors));
    assert.equal(laid.value.length, count);
    // Verify order & correctness: body 0's root moved cumulatively with the chain.
    assert.ok(laid.value[0]!.place !== null);
    for (const [i, piece] of laid.value.entries()) {
      assert.equal(piece.body, i);
      assert.ok(piece.place);
      assert.ok(Math.abs(evaluateStagedCurve(piece.place, 1)[0]! - 0.1) < 1e-12);
    }
    const checks = calls.filter(([value]) => typeof value === "number").length;
    const work = JSON.stringify({ checks, bodyReads, pending: pending.length });
    assert.ok(checks >= count - 1 && checks <= 8 * count, work);
    assert.ok(bodyReads >= count && bodyReads <= 64 * count, work);
    // A search through pending bodies for each root would ask whether
    // a parent is still pending at least n(n - 1)/2 times on this chain.
    assert.ok(pending.length <= count, work);
  });

  test("W29: a projection waits for the surface even when its origin is in the world", () => {
    const above = { ...TRIAL_ORIGIN, position: { x: 0, y: 1, z: 0 } };
    const raised = { ...TRIAL_ORIGIN, position: { x: 0, y: 0.25, z: 0 } };
    const declared = stageBases([drawRig([-1]), GROUND_RIG], [[], []], [{
      body: 0, from: 0, to: 1, keys: [], root: [[0, TRIAL_ORIGIN], [1, TRIAL_ORIGIN]],
      in: {
        type: "derived", rule: { type: "projected", from: { type: "world" }, onto: ["body-1"] },
        of: [{ type: "fixed", body: -1, link: -1, site: -1, transform: above }],
        bodies: Int32Array.of(1), statements: new Int32Array(), moment: -1,
      },
    }, {
      body: 1, from: 0, to: 1, keys: [], root: [[0, TRIAL_ORIGIN], [1, raised]],
    }], 1);
    const laid = acceptStaged(AutoMovieKinematicsBaseLaying.lay({ ...declared, carried: [] }));
    for (const second of [0, 0.5, 1])
      assert.ok(Math.abs(evaluateStagedCurve(laid[0]!.place!, second)[1]! -
        evaluateStagedCurve(laid[1]!.place!, second)[1]!) < 1e-12);
    assert.equal(evaluateStagedCurve(laid[0]!.place!, 1)[1], 0.25);
  });
});

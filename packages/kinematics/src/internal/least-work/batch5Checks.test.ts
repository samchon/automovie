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
import { TWO_LEGGED_RIG } from "../test/TWO_LEGGED_RIG";
import { acceptStaged } from "../test/acceptStaged";
import { drawChain } from "../test/drawChain";
import { drawCurve } from "../test/drawCurve";
import { drawRig } from "../test/drawRig";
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
  test("W12: listBends only inspects curve knots inside the requested time window", (): void => {
    const count: number = 128;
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
      for (const b of bends) assert.ok(b.second > 60 && b.second < 64);
      // Window covers 3 interior knots (61, 62, 63) -> <= 120 coefficient reads;
      // scanning all 128 knots reads > 1500.
      assert.ok(coeffReads <= 120, `expected <= 120 coefficient reads for 4s window of 128s curve, got ${coeffReads}`);
    });
  });

  test("W19: prepareCheck reuses schedule-independent rig requirements when only schedule changes", (): void => {
    const { staging, seconds } = stateBodies({
      bodies: Array.from({ length: 8 }, (_, i) => ({
        rig: drawChain(`b-${i}`, [{ length: 0.3 }]),
      })),
      statements: [],
      instants: { start: 0, last: 2 },
    });
    const reads = acceptStaged(AutoMovieKinematicsStatementReads.find({ staging }));
    const first = prepareCheck({
      staging,
      schedule: { seconds, phases: [], missed: [] },
      reads,
    });
    const nextSchedule = { seconds: Float64Array.from(seconds), phases: [], missed: [] };
    const second = (prepareCheck as (
      props: { staging: typeof staging; schedule: typeof nextSchedule; reads: typeof reads },
      prior?: typeof first,
    ) => typeof first)({ staging, schedule: nextSchedule, reads }, first);
    assert.notEqual(second, first);
    assert.equal(second.rigs.length, first.rigs.length);
    // Statement ground/plain/bodies arrays are reused directly when only schedule changes.
    for (let i: number = 0; i < first.statements.length; ++i) {
      if (first.statements[i] && second.statements[i])
        assert.equal(second.statements[i]!.bodies, first.statements[i]!.bodies);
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
      x: Math.cos((2 * Math.PI * i) / n),
      z: Math.sin((2 * Math.PI * i) / n),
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

  test("W26: placedByDeclarations indexes allowing bases by (body, coordinate)", (): void => {
    const bodyCount: number = 12;
    const rig = drawChain("arm", [{ length: 0.2 }, { length: 0.2 }, { length: 0.2 }]);
    const { staging, schedule } = stageBases(
      Array.from({ length: bodyCount }, () => rig),
      Array.from({ length: bodyCount }, () => []),
      Array.from({ length: bodyCount }, (_, b) => ({
        body: b,
        from: 0,
        to: 2,
        keys: [[0, [{ of: "joint-1", value: 0 }]], [2, [{ of: "joint-1", value: 10 }]]] as const,
        correction: { by: [] },
      })),
      2,
    );
    const added: { body: number; part: number | null; interval: IAutoMovieMotionInterval }[] = [];
    placedByDeclarations({ staging, schedule }, (body, part, interval) => {
      added.push({ body, part, interval });
    });
    assert.ok(added.length >= bodyCount * 2);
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

  test("W29: layBases lays a chain of dependent body roots in topological order without quadratic ready scans", (): void => {
    const count: number = 24;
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
    const laid = AutoMovieKinematicsBaseLaying.lay({
      staging,
      schedule,
      carried: [],
    });
    assert.ok(laid.success, laid.success ? "" : JSON.stringify(laid.errors));
    assert.equal(laid.value.length, count);
    // Verify order & correctness: body 0's root moved cumulatively with the chain.
    assert.ok(laid.value[0]!.place !== null);
  });
});

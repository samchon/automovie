import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedFrameDerived,
  IAutoMovieResolvedStaging,
  IAutoMovieRig,
  IAutoMovieStagingStatement,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieKinematicsContactReading } from "../../services/AutoMovieKinematicsContactReading";
import { acceptStaged } from "../test/acceptStaged";
import { askBoom } from "../test/askBoom";
import { playStated } from "../test/playStated";
import { writeBoom } from "../test/writeBoom";
import { createContext } from "./createContext";
import { findLoadOver } from "./findLoadOver";
import { frameParts } from "./frameParts";
import { instantRange } from "./instantRange";
import { measureMotion } from "./measureMotion";
import { prepareFramePlayer } from "./prepareFramePlayer";
import { prepareTrack } from "./prepareTrack";
import { prepareWay } from "./prepareWay";
import { sampleSeen } from "./sampleSeen";
import { sourceEffort } from "./sourceEffort";
import { sourceLoad } from "./sourceLoad";
import { sourcePower } from "./sourcePower";
import { sourceWay } from "./sourceWay";
import { traceMotion } from "./traceMotion";

const BLOCK: IAutoMovieRig = {
  type: "rig",
  id: "block",
  materials: [],
  sites: [],
  links: [{ id: "body", mass: null, solids: [] }],
};

describe("Round 2 P1 #11-#12 motion-measuring cycle, dead-preparation, and bounded-retention guards", (): void => {
  test("P1 #11: frameParts and prepareFramePlayer handle cyclic held references without stack overflow while keeping shared acyclic DAG children legal", (): void => {
    const fixed: IAutoMovieResolvedFrame = {
      type: "fixed",
      body: 0,
      link: 0,
      site: -1,
      transform: {
        position: { x: 0, y: 0, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      },
    };
    // Shared acyclic DAG child: both slots point to `fixed`.
    const sharedParent: IAutoMovieResolvedFrameDerived = {
      type: "derived",
      rule: {
        type: "between",
        members: [
          { frame: { type: "body", body: "mover" }, weight: 1 },
          { frame: { type: "body", body: "mover" }, weight: 1 },
        ],
      },
      of: [fixed, fixed],
      bodies: Int32Array.of(0),
      statements: new Int32Array(0),
      moment: -1,
    };
    assert.deepEqual(frameParts(sharedParent), [fixed, fixed, sharedParent]);

    // Self-referential and mutually-cyclic malformed held frames must not overflow the stack.
    const selfHeld: {
      type: "derived";
      rule: IAutoMovieResolvedFrameDerived["rule"];
      of: IAutoMovieResolvedFrame[];
      bodies: Int32Array;
      statements: Int32Array;
      moment: number;
    } = {
      type: "derived",
      rule: {
        type: "held",
        frame: { type: "body", body: "mover" },
        at: { type: "instant", id: "start" },
      },
      of: [],
      bodies: Int32Array.of(0),
      statements: new Int32Array(0),
      moment: 0,
    };
    selfHeld.of.push(selfHeld);
    assert.deepEqual(frameParts(selfHeld), [selfHeld]);

    const mutualA: typeof selfHeld = { ...selfHeld, of: [] };
    const mutualB: typeof selfHeld = { ...selfHeld, of: [] };
    mutualA.of.push(mutualB);
    mutualB.of.push(mutualA);
    assert.equal(frameParts(mutualA).length, 2);

    const played = playStated({
      end: 1,
      bodies: [{ id: "mover", rig: BLOCK, place: [[0, 1], 0, 0] }],
      statements: [],
    });
    const context = createContext(played, null);
    const playerSelf = prepareFramePlayer(context, [selfHeld]);
    const resSelf = playerSelf.place([selfHeld], 0.5, "right");
    assert.ok(!Array.isArray(resSelf) && "type" in resSelf && resSelf.type === "open");

    const playerMutual = prepareFramePlayer(context, [mutualA]);
    const resMutual = playerMutual.place([mutualA], 0.5, "right");
    assert.ok(!Array.isArray(resMutual) && "type" in resMutual && resMutual.type === "open");
  });

  test("P1 #12: sourceWay order=1 performs 0 speed reads at construction and one for each second and side", (): void => {
    let speedCalls: number = 0;
    const edges: number[] = Array.from({ length: 16 }, (_, i) => (i + 1) * 0.25);
    const prepare = () => sourceWay({
      speed: (second) => {
        ++speedCalls;
        return 2 * second + 1;
      },
      absent: () => null,
      order: 1,
      unit: "m/s",
      begun: 0,
      ended: 4,
      edges,
      resolution: 1e-4,
      shortest: 1e-3,
    });
    const source = prepare();
    assert.equal(speedCalls, 0, "order=1 must perform 0 speed reads at construction");

    const first = source.read(1.25, "right");
    assert.equal(speedCalls, 1);
    assert.ok(first.type === "range" && first.first === 3.5);
    // A second is measured once from each side, and another source of the same way knows nothing of it.
    const repeat = source.read(1.25, "right");
    assert.equal(speedCalls, 1);
    assert.deepEqual(repeat, first);
    const left = source.read(1.25, "left");
    assert.equal(speedCalls, 2);
    assert.ok(left.type === "range" && left.first === 3.5);
    assert.deepEqual(prepare().read(1.25, "right"), first);
    assert.equal(speedCalls, 3);
  });

  test("P1 #12: prepareWay evaluates off-knot antiderivatives with zero read-time quadrature, sampleSeen measures a second once and prepareTrack runs without an ad-hoc LRU", (): void => {
    // 1. prepareWay builds error-controlled Legendre antiderivative segments during preparation:
    //    512 off-knot queries perform ZERO `speeds` calls and match exact integrals to within resolution.
    let waySpeedCalls: number = 0;
    const way = prepareWay({
      speeds: (second) => {
        ++waySpeedCalls;
        // Smooth nonlinear speed `f(t) = t^4 + 2*t^2 + 3` whose exact integral is `t^5/5 + 2*t^3/3 + 3*t`.
        const t2: number = second * second;
        return [t2 * t2 + 2 * t2 + 3];
      },
      begun: 0,
      cuts: [0, 1, 2],
      whole: 2,
      resolution: 1e-4,
      shortest: 1e-3,
    });
    const callsAfterPrep: number = waySpeedCalls;
    assert.ok(callsAfterPrep > 0, "prepareWay must sample speeds during preparation");
    const exactIntegral = (t: number): number => {
      const t2: number = t * t;
      const t3: number = t2 * t;
      return (t3 * t2) / 5 + (2 * t3) / 3 + 3 * t;
    };
    const probeA: number = 0.123456;
    const ansA1 = way(probeA);
    assert.ok(Array.isArray(ansA1));
    assert.ok(
      Math.abs(ansA1[0]! - exactIntegral(probeA)) <= 1e-4,
      `expected exact antiderivative near ${exactIntegral(probeA)}, got ${ansA1[0]!}`,
    );
    // Flood with 512 off-knot queries across both cut intervals: ZERO read-time quadrature calls!
    for (let i: number = 1; i <= 256; ++i) {
      const t: number = (i * 0.99) / 257;
      const val = way(t);
      assert.ok(Array.isArray(val));
      assert.ok(Math.abs(val[0]! - exactIntegral(t)) <= 1e-4);
    }
    for (let i: number = 1; i <= 256; ++i) {
      const t: number = 1 + (i * 0.99) / 257;
      const val = way(t);
      assert.ok(Array.isArray(val));
      assert.ok(Math.abs(val[0]! - exactIntegral(t)) <= 1e-4);
    }
    const ansA2 = way(probeA);
    assert.equal(
      waySpeedCalls,
      callsAfterPrep,
      `prepareWay must perform 0 read-time quadrature calls across 512 off-knot queries (got ${waySpeedCalls - callsAfterPrep})`,
    );
    assert.deepEqual(ansA2, ansA1, "A/B/A answers must match bit-for-bit");

    // 2. sampleSeen measures each second once for as long as it is asked, and nothing beyond that.
    let seenCalls: number = 0;
    const measure = (second: number) => {
      ++seenCalls;
      return instantRange(second * 5);
    };
    const sampler = sampleSeen(measure);
    const sA1 = sampler.read(0.111, "right");
    for (let i: number = 1; i <= 256; ++i)
      sampler.read(0.2 + i * 0.001, "right");
    const callsBeforeSA2: number = seenCalls;
    const sA2 = sampler.read(0.111, "right");
    assert.equal(callsBeforeSA2, 257);
    assert.equal(seenCalls, callsBeforeSA2, "a second that was measured is not measured again");
    assert.deepEqual(sA2, sA1);
    assert.deepEqual(sampleSeen(measure).read(0.111, "right"), sA1);
    assert.equal(seenCalls, callsBeforeSA2 + 1, "another sampler knows nothing of the first");

    // 3. prepareTrack reuses default table (same pair identity) across 256 reads without an ad-hoc LRU.
    const played = playStated({
      end: 2,
      bodies: [{ id: "mover", rig: BLOCK, place: [[0, 2], 0, 0] }],
      statements: [],
    });
    let ofReads: number = 0;
    const fixed: IAutoMovieResolvedFrame = {
      type: "fixed",
      body: 0,
      link: 0,
      site: -1,
      transform: {
        position: { x: 0, y: 0, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      },
    };
    const wrapped: IAutoMovieResolvedFrameDerived = {
      type: "derived",
      rule: {
        type: "offset",
        from: { type: "body", body: "mover" },
        by: {
          position: { x: 0.1, y: 0, z: 0 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
        },
      },
      get of(): readonly IAutoMovieResolvedFrame[] {
        ++ofReads;
        return [fixed];
      },
      bodies: Int32Array.of(0),
      statements: new Int32Array(0),
      moment: -1,
    };
    const world: IAutoMovieResolvedFrame = {
      type: "fixed",
      body: -1,
      link: -1,
      site: -1,
      transform: {
        position: { x: 0, y: 0, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      },
    };
    const track = prepareTrack(
      createContext(played, null),
      world,
      wrapped,
      { start: 0, end: 2 },
    );
    const ofReadsAfterPrep: number = ofReads;
    const tA1 = track.read(0.01, "right");
    for (let i: number = 1; i <= 256; ++i)
      track.read(0.05 + (i * 1.9) / 257, "right");
    const tA2 = track.read(0.01, "right");
    assert.deepEqual(tA2, tA1);
    // `ofReads` must NOT grow by 256*3 from rebuilding `buildAskedTable` on every call;
    // only FrameReading.place reads `of` once per placement (no extra buildAskedTable walk!).
    assert.ok(
      ofReads - ofReadsAfterPrep <= 260,
      `prepareTrack must reuse defaultTable across 256 reads (got ${ofReads - ofReadsAfterPrep} .of accesses)`,
    );
  });

  test("hoists prepareBearingMeasure and preparePhaseContacts out of per-second loops in findLoadOver, sourceLoad, sourcePower, and sourceEffort", (): void => {
    const patchOutline = [
      { x: -0.5, z: -0.5 },
      { x: 0.5, z: -0.5 },
      { x: 0.5, z: 0.5 },
      { x: -0.5, z: 0.5 },
    ] as const;
    const floorRig: IAutoMovieRig = {
      type: "rig",
      id: "floor",
      materials: [{ id: "steel", friction: 0.6 }],
      sites: [
        {
          id: "face",
          on: {
            type: "link",
            id: "body",
            frame: {
              position: { x: 0, y: 0, z: 0 },
              rotation: { x: 0, y: 0, z: 0, w: 1 },
            },
          },
          material: "steel",
          surface: { type: "patch", outline: [...patchOutline] },
        },
      ],
      links: [{ id: "body", mass: null, solids: [] }],
    };
    const crateRig: IAutoMovieRig = {
      type: "rig",
      id: "crate",
      materials: [{ id: "steel", friction: 0.6 }],
      sites: [
        {
          id: "face",
          on: {
            type: "link",
            id: "body",
            frame: {
              position: { x: 0, y: 0, z: 0 },
              rotation: { x: 1, y: 0, z: 0, w: 0 },
            },
          },
          material: "steel",
          surface: { type: "patch", outline: [...patchOutline] },
        },
      ],
      links: [
        {
          id: "body",
          mass: {
            mass: 8,
            centre: { x: 0, y: 0.1, z: 0 },
            moments: { x: 0.1, y: 0.1, z: 0.1 },
            products: { x: 0, y: 0, z: 0 },
          },
          solids: [],
        },
        {
          id: "tray",
          mass: {
            mass: 2,
            centre: { x: 0, y: 0.2, z: 0 },
            moments: { x: 0.05, y: 0.05, z: 0.05 },
            products: { x: 0, y: 0, z: 0 },
          },
          solids: [],
        },
      ],
      joints: [
        {
          id: "lift",
          parent: "body",
          child: "tray",
          frame: {
            position: { x: 0, y: 0, z: 0 },
            rotation: { x: 0, y: 0, z: 0, w: 1 },
          },
          motion: {
            type: "axes",
            axes: [
              {
                id: "slide",
                motion: "slide",
                direction: { x: 0, y: 1, z: 0 },
                range: null,
                rest: 0,
                strength: { raising: { most: 200 }, lowering: { most: 200 } },
              },
            ],
          },
        },
      ],
    };
    const rel: IAutoMovieStagingStatement = {
      type: "relation",
      id: "on-floor",
      during: {
        type: "interval",
        from: { type: "instant", id: "start" },
        to: null,
      },
      meet: "surfaces",
      a: { type: "body", body: "floor", frame: "face" },
      b: { type: "body", body: "crate", frame: "face" },
    };
    // Crate (8 kg body + 2 kg tray = 10 kg) rests on the floor while its internal tray rises with
    // y_tray(t) = t^3 (v = 3 t^2, a = 6 t), so normal load grows linearly: 98.1 + 12 t N (104.1 N at t = 0.5).
    const played = playStated({
      end: 1,
      bodies: [
        { id: "floor", rig: floorRig, fixed: true },
        {
          id: "crate",
          rig: crateRig,
          place: [0, 0, 0],
          values: { lift: [0, 0, 0, 1] },
        },
      ],
      statements: [rel],
    });
    // Whoever prepares the contacts of a phase takes the friction of the floor once, and no pose asks for it again.
    let prepared: number = 0;
    const staging: IAutoMovieResolvedStaging = {
      ...played.staging,
      bodies: played.staging.bodies.map((body, number) => {
        if (number !== 0) return body;
        const { rig } = body.rig;
        return { ...body, rig: { ...body.rig, rig: {
          ...rig,
          get materials() {
            ++prepared;
            return rig.materials;
          },
        } } };
      }),
    };
    const context = createContext(
      { staging, schedule: played.schedule, motion: played.motion },
      null,
    );
    const statementIdx: number = played.staging.statements.findIndex(
      ({ statement }) => statement.type === "relation",
    );
    assert.ok(statementIdx >= 0);
    prepared = 0;
    const alone = AutoMovieKinematicsContactReading.read({
      staging, schedule: played.schedule, pieces: context.pieces, bodies: Int32Array.of(1), phase: 0,
    });
    assert.equal(alone.value.length, 1);
    assert.equal(prepared, 1);

    // 1. findLoadOver scans 30+ film frames AND bisects around t = 0.5 (104.1 N);
    // preparePhaseContacts must run at most twice (not 40+ times).
    prepared = 0;
    const over = findLoadOver({
      staging,
      schedule: played.schedule,
      motion: played.motion,
      relation: 0,
      interval: { start: 0, end: 1 },
      most: 104.1,
    });
    assert.equal(over.missing, null);
    assert.ok(
      over.second !== null && Math.abs(over.second - 0.5) <= 0.01,
      `expected crossing near 0.5 s, got ${String(over.second)}`,
    );
    assert.ok(
      prepared > 0 && prepared <= 2,
      `findLoadOver must hoist prepareBearingMeasure out of per-second scan + bisection (got ${prepared} preparations)`,
    );

    // 2. sourceLoad samples 15 timestamps with exact parity against 98.1 + 12*t N and <= 2 preparations.
    prepared = 0;
    const loadSrc = sourceLoad(context, statementIdx, "normal", { start: 0, end: 1 });
    const sampleTimes: number[] = Array.from({ length: 15 }, (_, i) => (i + 1) / 16);
    for (const s of sampleTimes) {
      const res = loadSrc.read(s, "right");
      assert.equal(res.type, "range");
      if (res.type === "range") {
        const wanted: number = 98.1 + 12 * s;
        assert.ok(Math.abs(res.first - wanted) <= 1e-2, `expected ~${wanted} N at t=${s}, got ${res.first}`);
      }
    }
    assert.ok(
      prepared > 0 && prepared <= 2,
      `sourceLoad must not re-prepare phase contacts per second (got ${prepared})`,
    );

    // 3. sourcePower samples 15 timestamps without re-preparing phase contacts per second.
    prepared = 0;
    const powerSrc = sourcePower(context, 1, { start: 0, end: 1 });
    for (const s of sampleTimes) {
      const res = powerSrc.read(s, "right");
      assert.equal(res.type, "range");
    }
    assert.ok(
      prepared <= 2,
      `sourcePower must hoist prepareBearingMeasure out of per-second loop (got ${prepared})`,
    );

    // 4. sourceEffort samples 15 timestamps on an active actuated coordinate. Each AutoMovieKinematicsContactReading.read
    // prepares the phase anew, so one preparation in all leaves no room for any. The questions of one context share
    // what they prepared, so a context that nobody has asked yet shows that one.
    const unasked = createContext(
      { staging, schedule: played.schedule, motion: played.motion },
      null,
    );
    prepared = 0;
    const effortSrc = sourceEffort(
      unasked,
      { body: 1, coordinates: Int32Array.of(0), shares: Float64Array.of(1) },
      { start: 0, end: 1 },
    );
    for (const s of sampleTimes) {
      const res = effortSrc.read(s, "right");
      assert.equal(res.type, "range");
      if (res.type === "range") {
        const wanted: number = (2 * (9.81 + 6 * s)) / 200;
        assert.ok(Math.abs(res.first - wanted) <= 1e-3, `expected ~${wanted} effort at t=${s}, got ${res.first}`);
      }
    }
    assert.equal(
      prepared,
      1,
      `sourceEffort must use hoisted measure.contactsAt instead of per-second ContactReading.read (got ${prepared})`,
    );
  });

  test("traceMotion shares one memoized track across value and rate sources with zero duplicate (second, side) reads (#7887)", (): void => {
    const { staging, schedule, motion } = writeBoom(30);
    const statement = askBoom(staging, {
      type: "within",
      measure: {
        type: "distance",
        from: { type: "world" },
        to: { type: "body", body: "excavator", frame: "teeth" },
        along: { x: 0, y: 1, z: 0 },
      },
      within: { most: 0 },
      tolerance: 0.1,
    });
    const baseContext = createContext({ staging, schedule, motion }, null);
    let readerSelections: number = 0;
    const seenSamples = new Set<string>();
    let totalPlacements: number = 0;
    let duplicatePlacements: number = 0;
    const selectBodies = baseContext.selectBodies!;
    const countedContext = {
      ...baseContext,
      selectBodies(
        targetMotion: Parameters<typeof selectBodies>[0],
        named: Parameters<typeof selectBodies>[1],
        roots: Parameters<typeof selectBodies>[2],
      ) {
        ++readerSelections;
        const inner = selectBodies(targetMotion, named, roots);
        return (
          second: Parameters<typeof inner>[0],
          side: Parameters<typeof inner>[1],
          stated?: Parameters<typeof inner>[2],
        ) => {
          const key = `${Object.is(second, -0) ? "-0" : second}:${side}`;
          ++totalPlacements;
          if (seenSamples.has(key)) ++duplicatePlacements;
          else seenSamples.add(key);
          return inner(second, side, stated);
        };
      },
    };
    const traced = acceptStaged(
      traceMotion(
        {
          staging,
          schedule,
          motion,
          statement,
          measure: 0,
          interval: { start: 0, end: 6 },
          tolerance: 0.01,
        },
        countedContext,
      ),
    );
    assert.equal(traced.unit, "m");
    assert.equal(readerSelections, 1, "value and rate sources must share one prepareTrack selection");
    assert.ok(totalPlacements > 0);
    assert.equal(
      duplicatePlacements,
      0,
      `value and rate must not evaluate any (second, side) twice (got ${duplicatePlacements}/${totalPlacements} duplicates)`,
    );
    // Parity check against measureMotion at interior and boundary instants.
    const value = new Float64Array(1);
    for (const second of [0, 1.5, 3, 4.5, 6]) {
      const [span] = acceptStaged(
        measureMotion({
          staging,
          schedule,
          motion,
          statement,
          measure: 0,
          interval: { start: second, end: second },
          question: null,
          side: second === 6 ? "left" : "right",
          resolution: 1e-4,
        }),
      ).spans;
      assert.ok(span?.type === "known");
      AutoMovieGeometryCubicPieceOperations.readStagedCurve(
        traced.values,
        second,
        second === 6 ? "left" : "right",
        value,
      );
      assert.ok(
        Math.abs(value[0]! - span.first) <= 0.01 + 1e-6,
        `mismatch at ${second}s: ${value[0]} vs ${span.first}`,
      );
    }
  });
});

import type {
  IAutoMovieResolvedSpan,
  IAutoMovieStaging,
  IAutoMovieStagingBody,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { standCurve } from "../curve-writing/standCurve";
import type { IKeptGap } from "../edge-passing/IKeptGap";
import type { IMovement } from "../leg-solving/IMovement";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createReachRig } from "../test/trial/createReachRig";
import { momentAt } from "../test/trial/momentAt";
import { placeBody } from "../test/trial/placeBody";
import { withTimed } from "../test/trial/withTimed";
import { prepareSpanReach } from "./prepareSpanReach";
import { readSpanReach } from "./readSpanReach";
describe("readSpanReach", (): void => {
  test.each([8, 16])("%i independent spans read the movement dependencies only once", (count) => {
    const rig = createReachRig("arm", ["x"], 1, 0);
    withTimed({
      ...TRIAL_SETTING, id: "arms", end: atMoment("end"),
      bodies: Array.from({ length: count }, (_, i) => placeBody("arm" + i, rig, {}, true)),
      statements: [momentAt("begin", 0), momentAt("end", 1)],
    }, (timed) => {
      let visits = 0;
      const holders = new Proxy(timed.holders, {
        get(target, key, receiver) {
          if (typeof key === "string" && /^\d+$/.test(key)) ++visits;
          return Reflect.get(target, key, receiver);
        },
      });
      const reach = prepareSpanReach({ ...timed, holders }, { gaps: [], masses: [], runs: [] });
      assert.equal(visits, 0);
      for (let body = 0; body < count; ++body) {
        const interval = { start: 0, end: 1 };
        const answer = reach({
          interval, violated: interval, worst: 0.5, seconds: Float64Array.of(0, 1),
          statements: new Int32Array(), violations: new Int32Array(),
          unknowns: [{ body, root: false, coordinates: Int32Array.of(0) }],
        });
        assert.deepEqual([...answer.bodies], [body]);
        assert.equal(answer.end, 1);
      }
      assert.equal(visits, timed.holders.length);
    });
  });

  test("closes reach transitively across gaps and masses while reading each edge list linearly", (): void => {
    const bodyCount: number = 32;
    const staging: IAutoMovieStaging = {
      ...TRIAL_SETTING,
      id: "reach-chain",
      end: atMoment("end"),
      bodies: Array.from(
        { length: bodyCount },
        (_, i): IAutoMovieStagingBody =>
          placeBody(`b${i}`, createReachRig(`b${i}`, ["x"], 1, 0), {}, true),
      ),
      statements: [momentAt("start", 0), momentAt("end", 1)],
    };
    withTimed(staging, (timed): void => {
      const span: IAutoMovieResolvedSpan = {
        interval: { start: 0, end: 1 },
        violated: { start: 0, end: 1 },
        worst: 0.5,
        seconds: Float64Array.of(0, 1),
        statements: new Int32Array(),
        violations: new Int32Array(),
        unknowns: [{ body: 0, root: false, coordinates: Int32Array.of(0) }],
      };
      // Chain bodies 0..15 via gaps and 15..31 via masses, plus disconnected edge.
      const rawGaps: IKeptGap[] = Array.from({ length: 15 }, (_, i) => ({
        a: { body: i, link: 0 },
        b: { body: i + 1, link: 0 },
        statement: -1,
        interval: { start: 0, end: 1 },
        gap: 0.01,
        found: 1,
        yields: -1,
      }));
      const rawMasses: IMovement.IMass[] = Array.from({ length: 16 }, (_, i) => ({
        phase: 0,
        mass: 1,
        interval: { start: 0, end: 1 },
        bodies: Int32Array.of(15 + i, 16 + i),
        centre: standCurve("place", [0, 0, 0], { start: 0, end: 1 }),
        load: null,
      }));
      let gapReads: number = 0;
      const countedGaps = new Proxy(rawGaps, {
        get(target, prop, receiver) {
          if (typeof prop === "string" && /^\d+$/.test(prop)) ++gapReads;
          return Reflect.get(target, prop, receiver);
        },
      });
      let massReads: number = 0;
      const countedMasses = new Proxy(rawMasses, {
        get(target, prop, receiver) {
          if (typeof prop === "string" && /^\d+$/.test(prop)) ++massReads;
          return Reflect.get(target, prop, receiver);
        },
      });
      let holderReads: number = 0;
      const countedHolders = new Proxy(timed.holders, {
        get(target, prop, receiver) {
          if (typeof prop === "string" && /^\d+$/.test(prop)) ++holderReads;
          return Reflect.get(target, prop, receiver);
        },
      });

      const reach = readSpanReach(
        { ...timed, holders: countedHolders },
        span,
        { gaps: countedGaps, masses: countedMasses, runs: [] },
      );

      assert.equal(reach.bodies.size, bodyCount);
      for (let i: number = 0; i < bodyCount; ++i)
        assert.ok(reach.bodies.has(i), `body ${i} should be reachable`);
      assert.equal(reach.end, 1);
      // Pre-indexing reads gaps once (15), masses at most twice (index + single expansion = 32),
      // and holders once (|holders|), vs O(B * (G + M + H)) >= 480 + 512 reads before.
      assert.equal(gapReads, rawGaps.length);
      assert.equal(massReads, 2 * rawMasses.length);
      assert.equal(holderReads, timed.holders.length);
    });
  });
});

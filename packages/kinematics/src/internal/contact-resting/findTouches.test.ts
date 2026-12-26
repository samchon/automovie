import type {
  IAutoMovieResolvedPieces,
  IAutoMovieRig,
  IAutoMovieStagedMotion,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { standCurve } from "../curve-writing/standCurve";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { momentAt } from "../test/trial/momentAt";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { timeStaging } from "../test/trial/timeStaging";
import { findTouches } from "./findTouches";

describe("findTouches stick-impact guards", (): void => {
  test("never calls write() when no stick or breaking meeting exists, and ignores multi-link stick impacts when all gaps are unavailable", (): void => {
    const singleRig = createBlockRig({ id: "b", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, sites: [] });
    const timedPass = timeStaging({
      ...TRIAL_SETTING,
      id: "pass-only",
      end: atMoment("end"),
      bodies: [placeBody("a", singleRig), placeBody("b", singleRig)],
      statements: [
        momentAt("begin", 0),
        momentAt("end", 1),
        { type: "meeting", id: "m", during: spanOf(atMoment("begin")), a: { bodies: ["a"] }, b: { bodies: ["b"] }, law: { type: "pass" } },
      ],
    });
    const life = { start: 0, end: 1 };
    const pieces: readonly IAutoMovieResolvedPieces[] = [0, 1].map((body) => ({
      body,
      interval: life,
      holder: -1,
      place: standCurve("place", [body, 0, 0], life),
      attitude: standCurve("attitude", [0, 0, 0, 1], life),
      coordinates: [],
      still: new Float64Array(0),
    }));
    let passWrites: number = 0;
    const passRes = findTouches(timedPass, {
      pieces,
      measured: [],
      touches: [],
      counts: new Map(),
      begin: 0,
      ends: () => Float64Array.of(1, 1),
      write: () => {
        ++passWrites;
        return null;
      },
    });
    assert.equal(passWrites, 0);
    assert.equal(passRes.next, null);

    // Multi-link bodies with NO solids -> read(a, b, ...) returns null (unavailable gap for all link pairs).
    // nearestStuckLinks must NOT accept an Infinity gap!
    const twoLinkNoSolids: IAutoMovieRig = {
      type: "rig",
      id: "two",
      materials: [],
      sites: [],
      links: [
        { id: "l0", mass: null, solids: [] },
        { id: "l1", mass: null, solids: [] },
      ],
      joints: [
        {
          id: "j0",
          parent: "l0",
          child: "l1",
          frame: TRIAL_ORIGIN,
          motion: { type: "axes", axes: [] },
        },
      ],
    };
    const timedStick = timeStaging({
      ...TRIAL_SETTING,
      id: "stick-no-solids",
      end: atMoment("end"),
      bodies: [placeBody("a", twoLinkNoSolids), placeBody("b", twoLinkNoSolids)],
      statements: [
        momentAt("begin", 0),
        momentAt("end", 1),
        { type: "meeting", id: "meets", during: spanOf(atMoment("begin")), a: { bodies: ["a"] }, b: { bodies: ["b"] }, law: { type: "stick" } },
      ],
    });
    const fakeMotion: IAutoMovieStagedMotion = {
      type: "staged-motion",
      staging: "stick-no-solids",
      digest: "d",
      interval: life,
      curves: [],
      bodies: [],
      orders: [],
      relations: [],
      instants: [],
      events: [
        {
          second: 0.4,
          statement: { path: ["meets"], passes: [] },
          kind: "impact",
          bodies: Int32Array.of(0, 1),
          relation: -1,
          normal: { x: 1, y: 0, z: 0 },
          point: { x: 0, y: 0, z: 0 },
          impulse: { x: 1, y: 0, z: 0 },
          speed: 2,
        },
      ],
    };
    let stickWrites: number = 0;
    const stickRes = findTouches(
      {
        ...timedStick,
        requests: [
          {
            members: [],
            leaders: new Int32Array(0),
            readers: new Int32Array(0),
            from: 0,
            to: 1,
          },
        ],
      },
      {
        pieces,
        measured: [],
        touches: [],
        counts: new Map(),
        begin: 0,
        ends: () => Float64Array.of(1, 1),
        write: () => {
          ++stickWrites;
          return fakeMotion;
        },
      },
    );
    assert.equal(stickWrites, 1, "write() must be called at most once");
    assert.equal(stickRes.next, null, "unavailable gaps on all link pairs must not accept an Infinity gap");
  });
});

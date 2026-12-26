import type {
  IAutoMovieRig,
  IAutoMovieStaging,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieKinematicsClearanceMeasuring } from "../../services/AutoMovieKinematicsClearanceMeasuring";
import { boundLinks } from "../staging-reporting/boundLinks";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { momentAt } from "../test/trial/momentAt";
import { placeBody } from "../test/trial/placeBody";
import { timeStaging } from "../test/trial/timeStaging";
import { boundApartLinks } from "./boundApartLinks";
import { measureClearances } from "./measureClearances";
import { openContext } from "./openContext";

describe("boundApartLinks and measureClearances pre-bounding filter", (): void => {
  test("boundApartLinks matches boundLinks distance bit-for-bit on moving bodies", (): void => {
    const rigA: IAutoMovieRig = createBlockRig({ id: "a", half: { x: 0.2, y: 0.2, z: 0.2 }, mass: 1, sites: [] });
    const rigB: IAutoMovieRig = createBlockRig({ id: "b", half: { x: 0.2, y: 0.2, z: 0.2 }, mass: 1, sites: [] });
    const staging: IAutoMovieStaging = {
      ...TRIAL_SETTING,
      id: "apart-parity",
      end: atMoment("end"),
      clearance: { margin: 0.05 },
      bodies: [
        placeBody("a", rigA, { place: TRIAL_ORIGIN }),
        placeBody("b", rigB, { place: { ...TRIAL_ORIGIN, position: { x: 1.5, y: 0.3, z: -0.2 } } }),
      ],
      statements: [momentAt("begin", 0), momentAt("end", 2)],
    };
    const timed = timeStaging(staging);
    const { motion } = openContext({
      staging: timed.staging,
      schedule: timed.schedule,
      pieces: timed.staging.bodies.map((_, body) => ({
        body,
        interval: { start: 0, end: 2 },
        holder: -1,
        place: {
          kind: "place",
          width: 3,
          times: Float64Array.of(0, 2),
          coefficients: Float64Array.of(body === 0 ? 0 : 1.5, 0.1, 0, 0, body === 0 ? 0 : 0.3, 0, 0, 0, body === 0 ? 0 : -0.2, 0, 0, 0),
        },
        attitude: {
          kind: "attitude",
          width: 4,
          times: Float64Array.of(0, 2),
          coefficients: Float64Array.of(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0),
        },
        coordinates: [],
        still: new Float64Array(0),
      })),
    });
    const ref = boundLinks(motion, [0, 1], { start: 0, end: 2 });
    const fast = boundApartLinks(motion, [0, 1], { start: 0, end: 2 });
    assert.equal(fast(0, 0, 1, 0), ref(0, 0, 1, 0));
  });

  test("measureClearances makes zero bound calls when all laws are absent, inside-only, or reused", (): void => {
    const baseRig: IAutoMovieRig = createBlockRig({ id: "a", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, sites: [] });
    const rigB: IAutoMovieRig = createBlockRig({ id: "b", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, sites: [] });
    const makePieces = (count: number) =>
      Array.from({ length: count }, (_, body) => ({
        body,
        interval: { start: 0, end: 1 },
        holder: -1,
        place: {
          kind: "place" as const,
          width: 3 as const,
          times: Float64Array.of(0, 1),
          coefficients: Float64Array.of(body === 0 ? 0 : 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0),
        },
        attitude: {
          kind: "attitude" as const,
          width: 4 as const,
          times: Float64Array.of(0, 1),
          coefficients: Float64Array.of(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0),
        },
        coordinates: [],
        still: new Float64Array(0),
      }));

    // 1. Absent laws (`clearance: null`) -> 0 bound calls.
    const timedNull = timeStaging({
      ...TRIAL_SETTING,
      id: "absent-laws",
      end: atMoment("end"),
      clearance: null,
      bodies: [
        placeBody("a", baseRig, { place: TRIAL_ORIGIN }, true),
        placeBody("b", rigB, { place: { ...TRIAL_ORIGIN, position: { x: 1, y: 0, z: 0 } } }),
      ],
      statements: [momentAt("begin", 0), momentAt("end", 1)],
    });
    const prepNull = AutoMovieKinematicsClearanceMeasuring.prepare({
      rigs: timedNull.staging.bodies.map(({ rig }) => rig),
    }).value;
    let nullBounds: number = 0;
    const resNull = measureClearances(
      {
        staging: timedNull.staging,
        schedule: timedNull.schedule,
        pieces: makePieces(2),
        prepared: prepNull,
        moving: [{ body: 1, interval: { start: 0, end: 1 } }],
        later: [],
        last: null,
      },
      (motion, bodies, interval) => {
        ++nullBounds;
        return boundApartLinks(motion, bodies, interval);
      },
    );
    assert.equal(resNull.success, true);
    assert.deepEqual(resNull.value, []);
    assert.equal(nullBounds, 0, "absent laws must trigger 0 bound calls");

    // 2. Inside-only rig relation -> 0 bound calls.
    const boxRig: IAutoMovieRig = {
      type: "rig",
      id: "nested",
      links: [
        {
          id: "outer",
          mass: null,
          solids: [{ kind: "box", id: "o", material: "steel", halfExtents: { x: 1, y: 1, z: 1 }, transform: TRIAL_ORIGIN }],
        },
        {
          id: "inner",
          mass: null,
          solids: [{ kind: "box", id: "i", material: "steel", halfExtents: { x: 0.1, y: 0.1, z: 0.1 }, transform: TRIAL_ORIGIN }],
        },
      ],
      joints: [
        {
          id: "slide",
          parent: "outer",
          child: "inner",
          frame: TRIAL_ORIGIN,
          motion: { type: "axes", axes: [{ id: "x", motion: "slide", direction: { x: 1, y: 0, z: 0 }, range: { least: -0.5, most: 0.5 }, rest: 0 }] },
        },
      ],
      relations: [{ type: "inside", id: "kept", group: ["inner"], volume: ["outer"], gap: 0.05, tolerance: 0.001 }],
      materials: [{ id: "steel", friction: 0.5, restitution: 0, compliance: 0, damping: 0 }],
    };
    const timedInside = timeStaging({
      ...TRIAL_SETTING,
      id: "inside-only",
      end: atMoment("end"),
      clearance: null,
      bodies: [placeBody("nested", boxRig, { place: TRIAL_ORIGIN }, true)],
      statements: [momentAt("begin", 0), momentAt("end", 1)],
    });
    const prepInside = AutoMovieKinematicsClearanceMeasuring.prepare({
      rigs: timedInside.staging.bodies.map(({ rig }) => rig),
    }).value;
    let insideBounds: number = 0;
    const insidePieces = [
      {
        body: 0,
        interval: { start: 0, end: 1 },
        holder: -1,
        place: { kind: "place" as const, width: 3 as const, times: Float64Array.of(0, 1), coefficients: new Float64Array(12) },
        attitude: {
          kind: "attitude" as const,
          width: 4 as const,
          times: Float64Array.of(0, 1),
          coefficients: Float64Array.of(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0),
        },
        coordinates: [null],
        still: Float64Array.of(0),
      },
    ];
    const resInside = measureClearances(
      {
        staging: timedInside.staging,
        schedule: timedInside.schedule,
        pieces: insidePieces,
        prepared: prepInside,
        moving: [{ body: 0, interval: { start: 0, end: 1 } }],
        later: [],
        last: null,
      },
      (motion, bodies, interval) => {
        ++insideBounds;
        return boundApartLinks(motion, bodies, interval);
      },
    );
    assert.equal(resInside.success, true);
    assert.equal(resInside.value.length, 1);
    assert.equal(insideBounds, 0, "inside-only pairs must trigger 0 distance-bound calls");

    // 3. Reused `last` measurements -> 0 bound calls on repeat.
    const timedClear = timeStaging({
      ...TRIAL_SETTING,
      id: "reused-clear",
      end: atMoment("end"),
      clearance: { margin: 0.05 },
      bodies: [
        placeBody("a", baseRig, { place: TRIAL_ORIGIN }, true),
        placeBody("b", rigB, { place: { ...TRIAL_ORIGIN, position: { x: 1, y: 0, z: 0 } } }),
      ],
      statements: [momentAt("begin", 0), momentAt("end", 1)],
    });
    const prepClear = AutoMovieKinematicsClearanceMeasuring.prepare({
      rigs: timedClear.staging.bodies.map(({ rig }) => rig),
    }).value;
    const clearPieces = makePieces(2);
    const moving = [{ body: 1, interval: { start: 0, end: 1 } }];
    let firstBounds: number = 0;
    const first = measureClearances(
      {
        staging: timedClear.staging,
        schedule: timedClear.schedule,
        pieces: clearPieces,
        prepared: prepClear,
        moving,
        later: [],
        last: null,
      },
      (motion, bodies, interval) => {
        ++firstBounds;
        return boundApartLinks(motion, bodies, interval);
      },
    );
    assert.equal(firstBounds, 1);
    let repeatBounds: number = 0;
    const repeat = measureClearances(
      {
        staging: timedClear.staging,
        schedule: timedClear.schedule,
        pieces: clearPieces,
        prepared: prepClear,
        moving,
        later: [],
        last: { schedule: timedClear.schedule, pieces: clearPieces, moving, later: [], measured: first.value },
      },
      (motion, bodies, interval) => {
        ++repeatBounds;
        return boundApartLinks(motion, bodies, interval);
      },
    );
    assert.equal(repeatBounds, 0, "reused pairs must trigger 0 bound calls");
    assert.deepEqual(repeat.value, first.value);
  });
});

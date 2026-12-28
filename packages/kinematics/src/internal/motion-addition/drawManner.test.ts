import {
  AutoMovieGeometryCounterRandomOperations,
  AutoMovieGeometryMath,
} from "@automovie/geometry";
import type {
  IAutoMovieResolvedSchedule,
  IAutoMovieResolvedStaging,
  IAutoMovieStagingManner,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieKinematicsPhaseCut } from "../../services/AutoMovieKinematicsPhaseCut";
import { prepareCutNormal } from "../normal-drawing/prepareCutNormal";
import { HORSE_TROTS_STAGING } from "../test/HORSE_TROTS_STAGING";
import { acceptStaged } from "../test/acceptStaged";
import { evaluateStagedCurve } from "../test/evaluateStagedCurve";
import { readStaged } from "../test/readStaged";
import { readWords } from "../test/readWords";
import { drawManner } from "./drawManner";

describe("Manner free draws", (): void => {
  test("prepares the +-2 cut normal once across all coordinates and matches uncached draws", (): void => {
    const end: number = 3;
    const manner: IAutoMovieStagingManner = {
      type: "manner",
      id: "loose",
      body: "horse",
      during: {
        type: "interval",
        from: { type: "instant", id: "start" },
        to: { type: "instant", id: "stop" },
      },
      shift: { free: 1 },
      seed: 4,
    };
    const staging: IAutoMovieResolvedStaging = acceptStaged(
      readStaged({
        ...HORSE_TROTS_STAGING,
        end: { type: "instant", id: "stop" },
        statements: [
          { type: "instant", id: "start", at: { type: "second", second: 0 } },
          { type: "instant", id: "stop", at: { type: "second", second: end } },
          manner,
        ],
      }),
    );
    const seconds: Float64Array = Float64Array.from(
      staging.moments,
      (moment, index) => (index === 0 ? 0 : moment.second ?? end),
    );
    const schedule: IAutoMovieResolvedSchedule = acceptStaged(
      AutoMovieKinematicsPhaseCut.cut({ staging, seconds, missed: [] }),
    );
    const number: number = staging.statements.findIndex(
      ({ statement }) => statement.type === "manner",
    );
    assert.ok(number >= 0);
    const props = {
      staging,
      schedule,
      additions: Int32Array.of(number),
      follows: [] as const,
      tolerance: { distance: 1e-4, angle: 1e-3, time: 1e-3 },
      pieces: staging.bodies.map((body, index) => ({
        body: index,
        interval: { start: 0, end },
        holder: -1,
        place: null,
        attitude: null,
        coordinates: body.rig.coordinates.map(() => null),
        still: Float64Array.from(body.rig.coordinates, (one) => one.rest),
      })),
    };
    const bodyIndex: number = staging.statements[number]!.bodies[0]!;
    const body = staging.bodies[bodyIndex]!;
    const coordCount: number = body.rig.coordinates.filter(
      ({ motion }) => motion !== "channel",
    ).length;
    assert.ok(coordCount >= 2);

    // Each exponential reads the words of its argument once, so the words count the exponentials.
    const { value: drawn, words: mannerExps } = readWords(() =>
      drawManner(props, number, () => ({ start: 0, end }), []));
    assert.equal(drawn.length, coordCount);

    // Independent control: prepare +-2 once, then invert each coordinate's seeded draw.
    const drawTwo = prepareCutNormal(-2, 2);
    const readStmt = staging.statements[number]!;
    const aloneHash: number = AutoMovieGeometryCounterRandomOperations.hashFnv1a32(
      JSON.stringify([readStmt.address.path, readStmt.address.passes]),
    );
    const { words: inversionExps } = readWords(() => {
      for (const use of drawn) {
        const coord = body.rig.coordinates[use.coordinate]!;
        const nameHash: number = AutoMovieGeometryCounterRandomOperations.hashFnv1a32(
          JSON.stringify([body.id, coord.of, coord.axis]),
        );
        const expected: number = drawTwo(
          AutoMovieGeometryMath.seededValue(0x73707264, 4, aloneHash, nameHash),
        );
        const mid: number = evaluateStagedCurve(use.curve, 1.5)[0]!;
        assert.ok(Math.abs(mid - expected) < 1e-12);
      }
    });
    // Exactly 1 setup exp for upperTail(2) + pure inversion exps (never 2 * coordCount tail exps).
    assert.ok(inversionExps.length >= coordCount);
    assert.equal(mannerExps.length, 1 + inversionExps.length);
  });
});

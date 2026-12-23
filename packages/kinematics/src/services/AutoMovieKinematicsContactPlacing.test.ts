import type {
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedSchedule,
  IAutoMovieResolvedStaging,
  IAutoMovieResolvedStatement,
  IAutoMovieRigidTransform,
  IAutoMovieStagingStatement,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { HORSE_TROTS_STAGING } from "../internal/test/HORSE_TROTS_STAGING";
import { acceptStaged } from "../internal/test/acceptStaged";
import { readStaged } from "../internal/test/readStaged";
import { AutoMovieKinematicsContactPlacing } from "./AutoMovieKinematicsContactPlacing";
import { AutoMovieKinematicsPhaseCut } from "./AutoMovieKinematicsPhaseCut";

describe("Places of contacts that rest", (): void => {
  const speed: number = 3;
  /** Three passes of 0.7 seconds, each contact 0.3 seconds long, along a direction in the plane. */
  const places = (x: number, z: number, turn: IAutoMovieRigidTransform["rotation"]): readonly (readonly [statement: IAutoMovieResolvedStatement, place: AutoMovieKinematicsContactPlacing.IPlace, middle: number])[] => {
    const staging: IAutoMovieResolvedStaging = acceptStaged(readStaged({
      ...HORSE_TROTS_STAGING,
      statements: HORSE_TROTS_STAGING.statements.flatMap((statement): readonly IAutoMovieStagingStatement[] =>
        statement.type === "cycle" ? [{ ...statement, until: { type: "passes", count: 3 } }] : statement.type === "instant" ? [statement] : []),
    }));
    const seconds = Float64Array.from(staging.moments, (moment, index) => {
      if (index === 0) return 0;
      const name: string = moment.statement?.path.at(-1) ?? "";
      const later: number = name.startsWith("fore-right") || name.startsWith("hind-left") ? 0.35 : 0;
      return moment.second ?? 0.7 * (moment.statement?.passes[0] ?? 3) + later + (name.endsWith("-up") ? 0.3 : 0);
    });
    const schedule: IAutoMovieResolvedSchedule = acceptStaged(AutoMovieKinematicsPhaseCut.cut({ staging, seconds, missed: [] }));
    const end: number = schedule.phases.at(-1)?.interval.end ?? 0;
    const pieces: IAutoMovieResolvedPieces = {
      body: 1, interval: { start: 0, end }, holder: -1, coordinates: (staging.bodies[1]?.rig.coordinates ?? []).map(() => null),
      still: Float64Array.from(staging.bodies[1]?.rig.coordinates ?? [], (one) => one.rest),
      place: { kind: "place", width: 3, times: Float64Array.of(0, end), coefficients: Float64Array.of(0, speed * x, 0, 0, 1.58, 0, 0, 0, 0, speed * z, 0, 0) },
      attitude: { kind: "attitude", width: 4, times: Float64Array.of(0, end), coefficients: Float64Array.from([turn.x, turn.y, turn.z, turn.w].flatMap((value) => [value, 0, 0, 0])) },
    };
    return acceptStaged(AutoMovieKinematicsContactPlacing.place({ staging, schedule, pieces: [pieces] })).flatMap((place) => {
      const statement = staging.statements[place.statement];
      return statement ? [[statement, place, ((seconds[statement.from] ?? 0) + (seconds[statement.to] ?? 0)) / 2] as const] : [];
    });
  };

  test("each end stands under its rest place in the middle of its contact", (): void => {
    const found = places(0, 1, { x: 0, y: 0, z: 0, w: 1 });
    assert.equal(found.length, 12);
    for (const [statement, place, middle] of found) {
      const name: string = statement.address.path.at(-1) ?? "";
      const fore: boolean = name.startsWith("fore");
      const side: number = name.includes("left") ? 0.2 : -0.2;
      assert.ok(Math.abs((place.values[0] ?? 0) - side) < 1e-6);
      assert.ok(Math.abs((place.values[2] ?? 0) - (speed * middle + (fore ? 1.3 : -0.3))) < 1e-6);
      assert.ok(Number.isNaN(place.values[1]));
    }
  });

  test("another direction of travel turns the places with it", (): void => {
    const half: number = Math.sqrt(0.5);
    const [ahead, aside] = [places(0, 1, { x: 0, y: 0, z: 0, w: 1 }), places(1, 0, { x: 0, y: half, z: 0, w: half })];
    ahead.forEach(([, place], index) => {
      assert.ok(Math.abs((aside[index]?.[1].values[0] ?? 0) - (place.values[2] ?? 0)) < 1e-6);
      assert.ok(Math.abs((aside[index]?.[1].values[2] ?? 0) + (place.values[0] ?? 0)) < 1e-6);
    });
  });
});

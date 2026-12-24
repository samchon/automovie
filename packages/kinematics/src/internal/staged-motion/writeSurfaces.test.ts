import type {
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedSchedule,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { writeSurfaces } from "./writeSurfaces";

/** Fails, as nothing is to be told. */
const never = (): void => assert.fail("A finding was told.");

const waves = { type: "gerstner", level: 0.5, waves: [] } as const;
const place = { translation: { x: 0, y: 1, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } as const;
const schedule = { seconds: Float64Array.of(0, 10, 2, 6) } as unknown as IAutoMovieResolvedSchedule;

/** A staging of one fluid whose surface lies on a frame. */
const fluidOn = (frame: object, law: object = { waves }): IAutoMovieResolvedStaging =>
  ({
    staging: { gravity: { x: 0, y: -9, z: 0 } },
    statements: [{
      address: { path: ["sea"], passes: [] }, statement: { type: "influence", law: { type: "fluid", ...law } },
      from: 2, to: 3, cuts: new Int32Array(0), frames: [frame as IAutoMovieResolvedFrame],
    }],
  }) as unknown as IAutoMovieResolvedStaging;

describe("the drawn waves of a fluid", (): void => {
  const link = { type: "fixed", body: 1, link: 0, site: 2, transform: place };

  test("come with their link, their time and the gravity they run by", (): void => {
    assert.deepEqual(writeSurfaces(fluidOn(link), schedule, 5, never), [{
      statement: { path: ["sea"], passes: [] }, interval: { start: 2, end: 5 }, body: 1, link: 0, place, waves, gravity: 9,
    }]);
  });

  test("are none where the fluid has no waves or never comes", (): void => {
    assert.deepEqual(writeSurfaces(fluidOn(link, {}), schedule, 5, never), []);
    assert.deepEqual(writeSurfaces(fluidOn(link), schedule, 1, never), []);
  });

  test("are told where no part can show them", (): void => {
    for (const frame of [{ ...link, body: -1, link: -1 }, { type: "derived" }]) {
      const told: string[] = [];
      assert.deepEqual(
        writeSurfaces(fluidOn(frame), schedule, 5, ({ kind, severity }) => told.push(`${severity} ${kind}`)), [],
      );
      assert.deepEqual(told, ["warning uncalculated"]);
    }
  });
});

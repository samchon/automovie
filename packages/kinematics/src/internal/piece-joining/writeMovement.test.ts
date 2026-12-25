import type {
  IAutoMovieStagedEvent,
  IAutoMovieStagedMotion,
  IAutoMovieStaging,
  IAutoMovieStagingResult,
} from "@automovie/interface";
import type { AutoMoviePhysicsLooseSimulation } from "@automovie/physics";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { layBase } from "../root-carrying/layBase";
import { createDrive } from "../test/trial/createDrive";
import { withTimed } from "../test/trial/withTimed";
import { writeMovement } from "./writeMovement";

const STAGE: IAutoMovieStaging = createDrive([]);

/** Something hits the box at a second, as a run of loose things tells it. */
const impactAt = (second: number): AutoMoviePhysicsLooseSimulation.IEvent => ({
  second, statement: -1, kind: "impact",
  a: { body: 1, link: null, loose: null }, b: { body: 2, link: null, loose: null },
  point: { x: 1, y: 0.1, z: 0 }, impulse: { x: 0, y: -3, z: 0 }, normal: { x: 0, y: -1, z: 0 }, speed: 1.5,
});

/** The events of the drive, in which two runs tell one impact each. */
const eventsUntil = (end?: number): readonly IAutoMovieStagedEvent[] =>
  withTimed(STAGE, (timed) => {
    const laid = valueOf(layBase(timed));
    const motion: IAutoMovieStagedMotion = valueOf(
      writeMovement(timed, { pieces: laid.pieces }, {
        name: "drive", loose: [3, 1].map((second) => ({ loose: [], events: [impactAt(second)] })), ...(end === undefined ? {} : { end }),
      }),
    );
    return motion.events.filter(({ kind }) => kind === "impact");
  });

describe("The motion of a movement in which loose things met", (): void => {
  test("it tells the impacts in order of time, each of no relation", (): void => {
    const events: readonly IAutoMovieStagedEvent[] = eventsUntil();
    assert.deepEqual(events.map(({ second, relation }) => [second, relation]), [[1, -1], [3, -1]]);
    const { point, impulse, normal, speed } = impactAt(1);
    assert.deepEqual([events[0]!.point, events[0]!.impulse, events[0]!.normal, events[0]!.speed], [point, impulse, normal, speed]);
  });

  test("one that ends earlier tells only what met before its end", (): void => {
    assert.deepEqual(eventsUntil(2).map(({ second }) => second), [1]);
  });

  test("splits a moving body's curves at an interior impact second so seams stay valid", (): void => {
    const events: readonly IAutoMovieStagedEvent[] = withTimed(STAGE, (timed) => {
      const laid = valueOf(layBase(timed));
      const motion: IAutoMovieStagedMotion = valueOf(
        writeMovement(timed, { pieces: laid.pieces }, {
          name: "drive-interior-impact",
          loose: [{ loose: [], events: [impactAt(1.5)] }],
        }),
      );
      return motion.events.filter(({ kind }) => kind === "impact");
    });
    assert.deepEqual(events.map(({ second }) => second), [1.5]);
  });
});

function valueOf<Value>(result: IAutoMovieStagingResult<Value, unknown>): Value {
  assert.ok(result.success, result.success ? "" : JSON.stringify(result.errors.map(({ segments, reason }) => ({ segments, reason }))));
  return result.value;
}

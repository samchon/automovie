import type {
  IAutoMovieStagedCurve,
  IAutoMovieStagedEvent,
  IAutoMovieStagedMotion,
  IAutoMovieStaging,
  IAutoMovieStagingResult,
} from "@automovie/interface";
import type { AutoMoviePhysicsLooseSimulation } from "@automovie/physics";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieKinematicsMotionPlaying } from "../../services/AutoMovieKinematicsMotionPlaying";
import { standCurve } from "../curve-writing/standCurve";
import { layBase } from "../root-carrying/layBase";
import { checkAttitude } from "../staged-motion/checkAttitude";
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

  test.each([8, 16])("%i impacts preserve a cubic whose interior leaves its endpoint chord", (count) => {
    withTimed(STAGE, (timed) => {
      const { pieces } = valueOf(layBase(timed));
      // With u = t/4, w = 1 - u(1-u)/4 and z = u(1-u)(1-2u).
      // Both ends are identity and w >= 15/16 throughout.
      const attitude: IAutoMovieStagedCurve = {
        kind: "attitude", width: 4, times: Float64Array.of(0, 4),
        coefficients: Float64Array.of(
          0, 0, 0, 0, 0, 0, 0, 0,
          0, 1 / 4, -3 / 16, 1 / 32, 1, -1 / 16, 1 / 64, 0,
        ),
      };
      const interval = { start: 0, end: 4 };
      const movement = {
        pieces: [
          ...pieces.filter(({ body }) => body !== 1),
          {
            body: 1, interval, holder: -1, attitude,
            place: standCurve("place", [0.02, 0.2, 0], interval),
            coordinates: [], still: new Float64Array(0),
          },
        ],
      };
      const events = Array.from({ length: count }, (_, i) => impactAt(4 * (i + 0.5) / count));
      const readers = [null, "drive"].flatMap((name) => [false, true].map((hit) => {
        const motion = valueOf(writeMovement(timed, movement, {
          name, loose: hit ? [{ loose: [], events }] : [],
        }));
        const turn = motion.curves[motion.bodies[1]!.placements[0]!.attitude]!;
        if (hit) {
          assert.deepEqual([...turn.times], [0, ...events.map(({ second }) => second), 4]);
          let reads = 0;
          const result = checkAttitude({
            ...turn, get coefficients() { ++reads; return turn.coefficients; },
          });
          assert.equal(result, null);
          assert.ok(reads <= 2, `${reads} reads of the same run`);
          // Change curvature without moving either endpoint of the last piece.
          const altered = turn.coefficients.slice();
          altered[16 * count + 1] = 4 - turn.times[count]!;
          altered[16 * count + 2] = -1;
          const fault = checkAttitude({ ...turn, coefficients: altered });
          assert.equal(fault?.piece, 0);
          assert.ok(fault?.found !== null);
        }
        return valueOf(AutoMovieKinematicsMotionPlaying.prepare({ motion })).read;
      }));
      for (const second of [3.75, events[0]!.second, 2, 0.125, events[0]!.second])
        for (const side of ["left", "right"] as const) {
          const samples = readers.map((read) => read({ second, side, rates: true }).bodies);
          for (const bodies of samples.slice(1)) assert.deepEqual(bodies, samples[0]);
        }
    });
  });

  test("inserting impacts preserves the original spin and the point on the crate in both writings", () => {
    withTimed(STAGE, (timed) => {
      const { pieces } = valueOf(layBase(timed));
      // In the first second (z,w)=(t,1-t). Each following second
      // starts half a turn further on, with continuous angular velocity.
      const attitude: IAutoMovieStagedCurve = {
        kind: "attitude", width: 4, times: Float64Array.of(0, 1, 2, 3, 4),
        coefficients: Float64Array.of(
          0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1, -1, 0, 0,
          0, 0, 0, 0, 0, 0, 0, 0, 1, -1, 0, 0, 0, -1, 0, 0,
          0, 0, 0, 0, 0, 0, 0, 0, 0, -1, 0, 0, -1, 1, 0, 0,
          0, 0, 0, 0, 0, 0, 0, 0, -1, 1, 0, 0, 0, 1, 0, 0,
        ),
      };
      const interval = { start: 0, end: 4 };
      const movement = {
        pieces: [
          ...pieces.filter(({ body }) => body !== 1),
          {
            body: 1, interval, holder: -1, attitude,
            place: standCurve("place", [0.02, 0.2, 0], interval),
            coordinates: [], still: new Float64Array(0),
          },
        ],
      };
      const readers = [null, "drive"].flatMap((name) => [false, true].map((hit) => {
        const motion = valueOf(writeMovement(timed, movement, {
          name, loose: hit ? [{ loose: [], events: [impactAt(0.5), impactAt(1.5)] }] : [],
        }));
        const turn = motion.curves[motion.bodies[1]!.placements[0]!.attitude]!;
        assert.deepEqual(turn.times, hit ? Float64Array.of(0, 0.5, 1, 1.5, 2, 3, 4) : attitude.times);
        return valueOf(AutoMovieKinematicsMotionPlaying.prepare({ motion })).read;
      }));
      for (const second of [0.75, 0.5, 0.25, 1.5, 0.5]) {
        for (const side of ["left", "right"] as const) {
          const samples = readers.map((read) => read({ second, side, rates: true }).bodies);
          for (const bodies of samples.slice(1)) assert.deepEqual(bodies, samples[0]);
          const crate = samples[0]![1]!;
          assert.ok(crate.type === "present" && crate.velocities);
          const z = second <= 1 ? second : 2 - second;
          const w = 1 - second;
          const squared = z * z + w * w;
          const q = crate.frames[5]!;
          const r = crate.frames[6]!;
          assert.ok(Math.abs(q - z / Math.sqrt(squared)) < 1e-15);
          assert.ok(Math.abs(r - w / Math.sqrt(squared)) < 1e-15);
          assert.ok(Math.abs(crate.velocities[5]! - 360 / (Math.PI * squared)) < 1e-12);
          // The outer face centre is 0.1 m along the local X axis.
          const x = crate.frames[0]! + 0.1 * (r * r - q * q);
          const y = crate.frames[1]! + 0.2 * q * r;
          assert.ok(Math.abs(x - (0.02 + 0.1 * (w * w - z * z) / squared)) < 1e-15);
          assert.ok(Math.abs(y - (0.2 + 0.2 * z * w / squared)) < 1e-15);
        }
      }
    });
  });
});

function valueOf<Value>(result: IAutoMovieStagingResult<Value, unknown>): Value {
  assert.ok(result.success, result.success ? "" : JSON.stringify(result.errors.map(({ segments, reason }) => ({ segments, reason }))));
  return result.value;
}

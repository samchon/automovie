import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieStagingStatement, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { drawChain } from "../test/drawChain";
import { evaluateStagedCurve } from "../test/evaluateStagedCurve";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { atMoment } from "../test/trial/atMoment";
import { baseOf } from "../test/trial/baseOf";
import { momentAt } from "../test/trial/momentAt";
import { offsetFrom } from "../test/trial/offsetFrom";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { playRounds } from "../test/trial/playRounds";
import { spanOf } from "../test/trial/spanOf";

const OPEN = { type: "open" } as const;

/** Degrees that the base states for the fold of the knee between the supports. */
const FOLD: number = 68.7;

/** The base: the turns of the hip and the knee at the begin, the lift, the fold, the landing and the end, each at rest. */
const KEYS = [[-20, 10], [-20, 10], [-34, FOLD], [20, 10], [20, 10]] as const;
const NAMES = ["begin", "lifts", "folds", "lands", "end"] as const;

/** Where the tip of two links of 0.5 m in one plane is. */
const tipOf = (hip: number, knee: number): IAutoMovieVector3 => {
  const [upper, lower] = [AutoMovieGeometryMath.radians(hip), AutoMovieGeometryMath.radians(hip + knee)];
  return {
    x: 0, y: 0.5 * (AutoMovieGeometryMath.cos(upper) + AutoMovieGeometryMath.cos(lower)),
    z: 0.5 * (AutoMovieGeometryMath.sin(upper) + AutoMovieGeometryMath.sin(lower)),
  };
};

/** The tip rests on a point 0.02 m nearer to the hip than its base has it. */
const support = (id: string, from: string, to: string, [hip, knee]: readonly [number, number]): IAutoMovieStagingStatement => {
  const { x, y, z } = tipOf(hip, knee);
  return {
    type: "relation", id, meet: "frames", during: spanOf(atMoment(from), atMoment(to)),
    a: offsetFrom(TRIAL_WORLD, { x, y: y - 0.02, z }), b: onBody("leg", "tip"), hold: { turnX: OPEN, turnY: OPEN, turnZ: OPEN },
  };
};

describe("A leg that swings between two supports", (): void => {
  const before = support("before", "begin", "lifts", KEYS[1]);
  const after = support("after", "lands", "end", KEYS[3]);
  // The knee crosses its whole range in 0.15 s, 0.05 s of it to gain and lose its speed. The shorter
  // swing leaves it hardly more before the fold and after it.
  const swings = [[1.5, 2], [1.16, 1.34]] as const;
  const held = [["both", [before, after]], ["the first", [before]], ["the second", [after]], ["none", []]] as const;
  for (const { folds, lands, name, supports } of swings.flatMap(([folds, lands]) => held.map(([name, supports]) => ({ folds, lands, name, supports }))))
    test(`keeps the fold that its base states at ${folds} s where ${name} of them moves the leg`, (): void => {
      const { movement, violations, detail } = playRounds({
        ...TRIAL_SETTING, id: "swing", end: atMoment("end"),
        bodies: [placeBody("leg", drawChain("leg", [
          { length: 0.5, freedom: { range: { least: -60, most: 60 }, speed: 600, acceleration: 12_000 } },
          { length: 0.5, freedom: { range: { least: 0, most: 90 }, speed: 900, acceleration: 18_000 } },
        ]), {}, true)],
        statements: [
          momentAt("begin", 0), momentAt("lifts", 1), momentAt("folds", folds), momentAt("lands", lands), momentAt("end", 3),
          baseOf("swings", "leg", spanOf(atMoment("begin"), atMoment("end")), KEYS.map(([hip, knee], index) => ({
            at: atMoment(NAMES[index]!),
            values: [{ of: "joint-1", value: hip, rate: 0 }, { of: "joint-2", value: knee, rate: 0 }],
          }))),
          ...supports,
        ],
      });
      assert.deepEqual(violations, [], detail);
      const at = (second: number): number => {
        const piece = movement.pieces.find(({ body, interval }) => body === 0 && interval.start <= second && second <= interval.end)!;
        return piece.coordinates[1] === null || piece.coordinates[1] === undefined
          ? piece.still[1]!
          : evaluateStagedCurve(piece.coordinates[1], second)[0]!;
      };
      assert.ok(Math.abs(at(folds) - FOLD) < 1, `folds by ${at(folds)} degrees: ${detail.slice(0, 1500)}`);
      const most: number = Math.max(...Array.from({ length: 101 }, (_, step) => at(1 + (lands - 1) * step / 100)));
      assert.ok(Math.abs(most - FOLD) < 1, `folds by at most ${most} degrees`);
    });
});

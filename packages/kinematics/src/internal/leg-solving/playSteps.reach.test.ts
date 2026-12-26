import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieRig, IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { evaluateStagedCurve } from "../test/evaluateStagedCurve";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { atMoment } from "../test/trial/atMoment";
import { createReachRig } from "../test/trial/createReachRig";
import { meetAt } from "../test/trial/meetAt";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { offsetFrom } from "../test/trial/offsetFrom";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { playRounds } from "../test/trial/playRounds";
import { spanOf } from "../test/trial/spanOf";

/** Metres of each of the two bars. */
const BAR: number = 0.45;

/** Degrees at which shoulder and elbow rest, with the tip 0.3 m ahead of the shoulder and 0.2 m below it. */
const REST: readonly number[] = [-32.7, 132.8];

/** The tip goes on to 0.75 m ahead at the same height, as a hand goes to a glass on a table. */
const TARGET = { x: 0, y: -0.2, z: 0.75 };

/**
 * Share by which a speed has to change before anybody sees it.
 *
 * @reference [P. Werkhoven, H. P. Snippe and A. Toet, Visual processing of optic acceleration, Vision Research 32(12):2313-2329 (1992)](https://www.academia.edu/21209741/Visual_processing_of_optic_acceleration), abstract: 17 % for modulations of speed.
 */
const SEEN: number = 0.17;

const createArm =(): IAutoMovieRig => {
  const rig: IAutoMovieRig = createReachRig("arm", ["x", "x"], BAR, 0);
  return {
    ...rig,
    joints: rig.joints!.map((joint, index) => joint.motion.type !== "axes" ? joint : {
      ...joint, motion: { ...joint.motion, axes: joint.motion.axes.map((axis) => ({ ...axis, rest: REST[index]! })) },
    }),
  };
};

test.each([{ clear: 0 }, { clear: 0.035 }])("a reach that comes $clear m from above to its target has one greatest speed", ({ clear }): void => {
  const over: number = 1.21;
  const open = { type: "open" } as const;
  const { movement, violations, detail } = playRounds({
    ...TRIAL_SETTING, id: "reaches", end: atMoment("end"), bodies: [placeBody("arm", createArm(), {}, true)],
    statements: [
      momentAt("begin", 0), momentAt("meets", over), momentAt("end", 2),
      meetAt("holds", spanOf(atMoment("meets"), atMoment("end")), offsetFrom(TRIAL_WORLD, TARGET), onBody("arm", "tip"), {
        hold: { turnX: open, turnY: open, turnZ: open },
        begin: { over: 0, clear, approach: { from: atMoment("begin"), pace: { type: "eased", peak: 0.343 } } },
      }),
    ],
  });
  const curves: readonly (IAutoMovieStagedCurve | null)[] = movement.pieces[0]!.coordinates;
  const tipAt = (second: number): { readonly y: number; readonly z: number; readonly speed: number } => {
    const [shoulder, elbow] = curves.map((curve) => evaluateStagedCurve(curve!, second, 0)[0]!);
    const [first, second_] = curves.map((curve) => AutoMovieGeometryMath.radians(evaluateStagedCurve(curve!, second, 1)[0]!));
    const [one, both] = [AutoMovieGeometryMath.radians(shoulder!), AutoMovieGeometryMath.radians(shoulder! + elbow!)];
    const [y, z] = [one, both].reduce(([down, ahead], angle) =>
      [down! - BAR * AutoMovieGeometryMath.sin(angle), ahead! + BAR * AutoMovieGeometryMath.cos(angle)], [0, 0]);
    const rise: number = -BAR * (AutoMovieGeometryMath.cos(one) * first! + AutoMovieGeometryMath.cos(both) * (first! + second_!));
    const go: number = -BAR * (AutoMovieGeometryMath.sin(one) * first! + AutoMovieGeometryMath.sin(both) * (first! + second_!));
    return { y: y!, z: z!, speed: Math.sqrt(rise * rise + go * go) };
  };
  const { distance } = TRIAL_SETTING.tolerance;
  near(tipAt(over).y, TARGET.y, distance, `height at the target ${detail}`);
  near(tipAt(over).z, TARGET.z, distance, `way at the target ${detail}`);
  if (clear > 0) assert.ok(tipAt(over - over / 4).y >= TARGET.y + clear - distance, `too low before it ${tipAt(over - over / 4).y} ${detail}`);
  assert.deepEqual(violations, [], detail);
  const steps: number = 300;
  const speeds: readonly number[] = Array.from({ length: steps + 1 }, (_, index) => tipAt((over * index) / steps).speed);
  const greatest: number = Math.max(...speeds);
  const at: number = speeds.indexOf(greatest);
  const again: number = Math.max(...[speeds.slice(0, at + 1).reverse(), speeds.slice(at)].map(riseOf));
  assert.ok(again <= SEEN, `the speed rises again by ${again} ${JSON.stringify(speeds.filter((_, index) => index % 15 === 0))} ${detail}`);
});

/** The most by which a speed rises again on its way from the greatest one down to a tenth of it, as a share of the mean of both. */
function riseOf(speeds: readonly number[]): number {
  let low: number = Infinity;
  let most: number = 0;
  for (const speed of speeds) {
    if (speed < speeds[0]! / 10) break;
    low = Math.min(low, speed);
    most = Math.max(most, (2 * (speed - low)) / (speed + low));
  }
  return most;
}

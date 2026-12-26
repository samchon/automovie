import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieRig, IAutoMovieStagedCurve, IAutoMovieStagingStatement } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsEasedStep } from "../../services/AutoMovieKinematicsEasedStep";
import { acceptStaged } from "../test/acceptStaged";
import { evaluateStagedCurve } from "../test/evaluateStagedCurve";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { goalOnValue } from "../test/trial/goalOnValue";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { playRounds } from "../test/trial/playRounds";
import { spanOf } from "../test/trial/spanOf";

/** Degrees per second that the hinge allows. */
const SPEED: number = 60;

/** One bar of 1 m that turns about Y. At 0 degrees it points along Z. */
const createBar = (acceleration?: number): IAutoMovieRig => ({
  type: "rig", id: "bar",
  materials: [{ id: "steel", friction: 0.5, restitution: 0, compliance: 0, damping: 0 }],
  links: [{ id: "mount", mass: null, solids: [] }, { id: "bar", mass: null, solids: [] }],
  joints: [{
    id: "hinge", parent: "mount", child: "bar", frame: TRIAL_ORIGIN,
    motion: { type: "axes", axes: [{ id: "turn", motion: "turn", direction: { x: 0, y: 1, z: 0 }, range: { least: -170, most: 170 }, rest: 0, speed: SPEED, ...(acceleration === undefined ? {} : { acceleration }) }] },
  }],
  sites: [{ id: "tip", material: "steel", surface: { type: "point" }, on: { type: "link", id: "bar", frame: { ...TRIAL_ORIGIN, position: { x: 0, y: 0, z: 1 } } } }],
});

/** Play the bar with some statements, and give the seconds of its moments and the way of its hinge. */
function play(statements: readonly IAutoMovieStagingStatement[], acceleration?: number) {
  const { timed, movement, violations, detail } = playRounds({
    ...TRIAL_SETTING, id: "bar", end: atMoment("end"), bodies: [placeBody("bar", createBar(acceleration), {}, true)], statements,
  });
  const curve: IAutoMovieStagedCurve = movement.pieces.find(({ body }) => body === 0)!.coordinates[0]!;
  assert.deepEqual(violations, [], detail);
  return {
    detail,
    secondOf: (id: string): number =>
      timed.schedule.seconds[timed.staging.statements.find(({ statement }) => statement.type === "instant" && statement.id === id)!.from]!,
    read: (second: number, order: 0 | 1 = 0): number => evaluateStagedCurve(curve, second, order)[0]!,
  };
}

test.each([
  // The speed rises and falls within a tenth of a second each, so the ramps cost one tenth beside the angle over the speed.
  { angle: 30, acceleration: 600, seconds: 0.6 },
  { angle: -120, acceleration: 600, seconds: 2.1 },
  // Without a bound of the gain it is one eased step, whose greatest speed is 1.5 / (1 - bend) times the mean one.
  { angle: 90, acceleration: undefined, seconds: (1.5 * 1.5) / (1 - (3.5 - Math.sqrt(4.25)) / 8) },
])("a swing of $angle degrees between two holds takes the least time that its speed allows", ({ angle, acceleration, seconds }): void => {
  const holds = (id: string, value: number, when: ReturnType<typeof spanOf>): IAutoMovieStagingStatement => ({
    ...goalOnValue({ id, at: atMoment("begin"), body: "bar", of: "hinge", axis: "turn", value, spread: 0 }), when,
  });
  const { detail, read, secondOf } = play([
    momentAt("begin", 0), momentAt("leaves", 0.5),
    { type: "instant", id: "arrives", bounds: [{ after: atMoment("leaves"), least: 0 }] },
    { type: "instant", id: "end", bounds: [{ after: atMoment("arrives"), least: 0.5, most: 0.5 }] },
    holds("before", 0, spanOf(atMoment("begin"), atMoment("leaves"))),
    {
      type: "path", id: "swings", during: spanOf(atMoment("leaves"), atMoment("arrives")), pace: { type: "fastest" },
      course: {
        type: "points", frame: onBody("bar", "tip"), in: onBody("bar", "mount"), attitude: { type: "free" },
        points: Array.from({ length: 9 }, (_, index) => {
          const turn: number = AutoMovieGeometryMath.radians((angle * index) / 8);
          return { place: { x: AutoMovieGeometryMath.sin(turn), y: 0, z: AutoMovieGeometryMath.cos(turn) } };
        }),
      },
    },
    holds("behind", angle, spanOf(atMoment("arrives"), atMoment("end"))),
  ], acceleration);
  near(secondOf("arrives") - 0.5, seconds, TRIAL_SETTING.tolerance.time, `the swing ${detail}`);
  for (const second of [0, 0.25, 0.5]) near(read(second), 0, TRIAL_SETTING.tolerance.angle, `held at ${second}`);
  for (const later of [0, 0.25, 0.5]) near(read(secondOf("arrives") + later), angle, TRIAL_SETTING.tolerance.angle, `held ${later} s behind it`);
});

test.each([
  { name: "by itself", stated: null },
  { name: "over a base that ends beside it", stated: 30 },
])("a reach $name has the one greatest speed that its pace states", ({ stated }): void => {
  // Fastest it turns by 1.498 times 36 degrees over 1.5 s, which the hinge allows.
  const [value, over, peak]: readonly [number, number, number] = [36, 1.5, 0.343];
  const { detail, read } = play([
    momentAt("begin", 0), momentAt("meets", over), momentAt("end", 2),
    ...(stated === null ? [] : [{
      type: "base" as const, id: "strokes", body: "bar", during: spanOf(atMoment("begin"), atMoment("end")), pace: { type: "eased" as const },
      keys: [{ at: atMoment("begin"), values: [{ of: "hinge", axis: "turn", value: 0 }] }, { at: atMoment("meets"), values: [{ of: "hinge", axis: "turn", value: stated }] }],
    }]),
    {
      ...goalOnValue({ id: "reaches", at: atMoment("meets"), body: "bar", of: "hinge", axis: "turn", value, spread: 0 }),
      approach: { from: atMoment("begin"), pace: { type: "eased", peak } },
    },
  ]);
  const { greatest } = acceptStaged(AutoMovieKinematicsEasedStep.shape({ peak, meets: { type: "share", share: 1 } }));
  const steps: number = 300;
  const speeds: readonly number[] = Array.from({ length: steps + 1 }, (_, index) => read((over * index) / steps, 1));
  const peaks: readonly number[] = speeds.flatMap((speed, index) =>
    index > 0 && index < steps && speed > speeds[index - 1]! && speed >= speeds[index + 1]! ? [index / steps] : []);
  assert.equal(peaks.length, 1, `${peaks} ${detail}`);
  near(peaks[0]!, peak, 1 / steps, "the share of the time at which it is fastest");
  near(Math.max(...speeds), (greatest * value) / over, 0.1, "degrees per second there");
  near(read(over), value, TRIAL_SETTING.tolerance.angle, "where it meets");
});

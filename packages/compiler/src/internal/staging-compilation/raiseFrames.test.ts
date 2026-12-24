import type { IAutoMovieStaging, IAutoMovieStagingAddition, IAutoMovieStagingStatement, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { atMoment } from "../test/trial/atMoment";
import { createReachRig } from "../test/trial/createReachRig";
import { createTrialReader } from "../test/trial/createTrialReader";
import { goalOnPlace } from "../test/trial/goalOnPlace";
import type { ITrialReader } from "../test/trial/ITrialReader";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { TRIAL_LOCATION } from "../test/trial/TRIAL_LOCATION";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";

const { distance } = TRIAL_SETTING.tolerance;
const HEIGHT: number = 0.02;

/** Seconds between the moments too, where nothing was solved on purpose. */
const SECONDS: readonly number[] = Array.from({ length: 41 }, (_, index) => index / 10);

/** Lift the tip in the world: not at all at both ends, and by a height in the middle. */
const lift = (height: number): IAutoMovieStagingAddition => ({
  type: "addition", id: "lifts", location: TRIAL_LOCATION, during: spanOf(atMoment("begin"), atMoment("end")), ramp: 0,
  law: { type: "keys", curve: { keys: [{ at: atMoment("begin"), value: 0 }, { at: atMoment("half"), value: 1 }, { at: atMoment("end"), value: 0 }] } },
  on: [{ type: "frame", frame: onBody("arm", "tip"), in: TRIAL_WORLD, move: { x: 0, y: height, z: 0 } }],
});

/** An arm of three hinges about X, bent at rest, which nothing else moves. */
const play = (...more: readonly IAutoMovieStagingStatement[]): ITrialReader => {
  const staging: IAutoMovieStaging = {
    ...TRIAL_SETTING, id: "lifts", end: atMoment("end"),
    bodies: [placeBody("arm", createReachRig("arm", ["x", "x", "x"], 0.5, 30), {}, true)],
    statements: [momentAt("begin", 0), momentAt("half", 2), momentAt("end", 4), ...more],
  };
  return createTrialReader(staging);
};
const tipAt = (reader: ITrialReader, second: number): IAutoMovieVector3 => reader.frame("arm", "tip", second).position;

describe("A frame that an addition moves", (): void => {
  test("it goes as far as stated, and to no side between the solved seconds", (): void => {
    const plain: ITrialReader = play();
    const lifted: ITrialReader = play(lift(HEIGHT));
    near(tipAt(lifted, 2).y - tipAt(plain, 2).y, HEIGHT, distance, "the lift in the middle");
    for (const second of SECONDS) {
      const [from, to] = [tipAt(plain, second), tipAt(lifted, second)];
      near(to.x, from.x, distance, `X at ${second} s`);
      near(to.z, from.z, distance, `Z at ${second} s`);
      assert.ok(to.y - from.y > -distance && to.y - from.y < HEIGHT + distance, `the height at ${second} s`);
    }
  });

  test("a wish on the same frame comes before it", (): void => {
    const place: IAutoMovieVector3 = tipAt(play(), 2);
    const { x, y, z } = tipAt(play(goalOnPlace("stays", atMoment("half"), onBody("arm", "tip"), place), lift(HEIGHT)), 2);
    [[x, place.x], [y, place.y], [z, place.z]].forEach(([value, expected], axis) => near(value!, expected!, distance, `axis ${axis} of the tip`));
  });

  test("one of no size changes nothing", (): void => {
    const [plain, same] = [play(), play(lift(0))];
    for (const second of SECONDS) assert.deepEqual(tipAt(same, second), tipAt(plain, second));
  });
});

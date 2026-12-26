import type { IAutoMovieStaging, IAutoMovieStagingAddition, IAutoMovieStagingAdditionTarget, IAutoMovieStagingStatement, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { atMoment } from "../test/trial/atMoment";
import { createReachRig } from "../test/trial/createReachRig";
import { createRowRig } from "../test/trial/createRowRig";
import { createTrialReader } from "../test/trial/createTrialReader";
import { goalOnPlace } from "../test/trial/goalOnPlace";
import type { ITrialReader } from "../test/trial/ITrialReader";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { turnBy } from "../test/trial/turnBy";

const { distance } = TRIAL_SETTING.tolerance;
const HEIGHT: number = 0.02;

/** Seconds between the moments too, where nothing was solved on purpose. */
const SECONDS: readonly number[] = Array.from({ length: 41 }, (_, index) => index / 10);

/** Lift the tip in the world: not at all at both ends, and by a height in the middle. */
const lift = (height: number): IAutoMovieStagingAddition => ({
  type: "addition", id: "lifts", during: spanOf(atMoment("begin"), atMoment("end")), ramp: 0,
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

  test("mixed targets follow the named axes through playback and cancellation", (): void => {
    const [a, b] = ["a", "b"].map((of, i): IAutoMovieStagingAdditionTarget => ({
      type: "coordinate", coordinate: { body: "row", of, axis: "turn" }, factor: i === 0 ? 12 : 8,
    }));
    const spin: IAutoMovieStagingAdditionTarget = {
      type: "frame", frame: onBody("row", "bLink"), in: onBody("arm", "tip"), turn: { x: 10, y: 0, z: 0 },
    };
    const tip: IAutoMovieStagingAdditionTarget = {
      type: "frame", frame: onBody("arm", "tip"), in: onBody("row", "bLink"), move: { x: 0, y: HEIGHT, z: 0 },
    };
    const rest: IAutoMovieVector3 = tipAt(play(), 0);
    const check = (on: IAutoMovieStagingAddition["on"], ramp: number, until?: string): void => {
      const addition: IAutoMovieStagingAddition = { ...lift(HEIGHT), on, ramp };
      const reader = createTrialReader({
        ...TRIAL_SETTING, id: "mixed", end: atMoment("end"),
        bodies: [
          placeBody("arm", createReachRig("arm", ["x", "x", "x"], 0.5, 30), {}, true),
          placeBody("row", createRowRig("row", ["a", "b"]), {}, true),
        ],
        statements: [
          momentAt("begin", 0), momentAt("half", 2), momentAt("end", 4),
          until === undefined ? addition : { type: "group", id: "short", until: atMoment(until), statements: [addition] },
        ],
      });
      assert.deepEqual(reader.findings, []);
      assert.deepEqual(reader.warnings, []);
      // Both hinges share a requested turn. The shift reads the axes after
      // coordinate additions, before either frame is raised.
      const base: number = (on.includes(a!) ? 12 : 0) + (on.includes(b!) ? 8 : 0);
      const turn: number = on.includes(spin) ? 10 : 0;
      for (const second of [0, 1, 2, 4]) {
        const cancelled: boolean = until !== undefined && reader.moment(until) <= second;
        const weight: number = cancelled || second === 4 ? 0 : second / 2;
        const rate: number = !cancelled && second === 1 ? 0.75 : 0;
        const { x, w } = turnBy("x", base * weight);
        const end = tipAt(reader, second);
        near(end.x, rest.x, distance / 8, "tip X");
        near(end.y, rest.y + HEIGHT * weight * (1 - 2 * x * x), distance / 8, "tip Y");
        near(end.z, rest.z + HEIGHT * weight * 2 * x * w, distance / 8, "tip Z");
        near(reader.frame("row", "bLink", second).rotation.x, turnBy("x", (base + turn) * weight).x, 1e-6, "rotation");
        for (const [name, amplitude] of [["a.turn", on.includes(a!) ? 12 : 0], ["b.turn", on.includes(b!) ? 8 : 0]] as const) {
          near(reader.value("row", name, second), (amplitude + turn / 2) * weight, 1e-5, name);
          near(reader.rate("row", name, second), (amplitude + turn / 2) * rate, 1e-5, name);
        }
      }
    };
    for (const ramp of [0, 0.2]) {
      check([tip], ramp);
      check([spin, tip], ramp);
      check([tip, spin], ramp);
      check([spin, a!, tip], ramp);
      for (const on of [[a!, b!, tip], [tip, a!, b!]]) {
        check(on, ramp);
        if (ramp > 0) for (const until of ["begin", "half"]) check(on, ramp, until);
      }
    }
  });

  test("one of no size changes nothing", (): void => {
    const [plain, same] = [play(), play(lift(0))];
    for (const second of SECONDS) assert.deepEqual(tipAt(same, second), tipAt(plain, second));
  });
});

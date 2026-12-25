import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieStagingGoal,
  IAutoMovieStagingMeetingLaw,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { findingsOf } from "../finding-placing/findingsOf";
import { EMPTY_OUTSIDE } from "../outside-influence/EMPTY_OUTSIDE";
import { atMoment } from "../test/trial/atMoment";
import { goalOnPlace } from "../test/trial/goalOnPlace";
import { near } from "../test/trial/near";
import { onBody } from "../test/trial/onBody";
import { playBlow } from "../test/trial/playBlow";
import { eventsOfImpacts } from "./eventsOfImpacts";
import { impactsAt } from "./impactsAt";
import { meetOutside } from "./meetOutside";
import { strikesAt } from "./strikesAt";
import { struckTurnings } from "./struckTurnings";

const EXACT: number = 1e-6;
const ELASTIC: IAutoMovieStagingMeetingLaw = { type: "solid", rebound: 1 };

/** What each body gains along Y, by its number, with how many pairs met. */
const gainsOf = (law: IAutoMovieStagingMeetingLaw, short: number = 0): { readonly met: number; readonly gains: ReadonlyMap<number, number> } =>
  playBlow({ law, short }, (timed, pieces) => {
    const { met, gains } = impactsAt(timed, pieces, strikesAt(timed).get(1)!).value;
    return { met: met.length, gains: new Map(gains.map(({ body, impulse }) => [body, impulse.y])) };
  });

describe("An impact between two bodies that are led", (): void => {
  test("two equal ones that rebound whole change their speeds", (): void => {
    const { met, gains } = gainsOf(ELASTIC);
    assert.equal(met, 1);
    near(gains.get(0)!, -6, EXACT, "2 kg from 3 m/s to rest");
    near(gains.get(1)!, 6, EXACT, "2 kg from rest to 3 m/s");
  });

  test("without a rebound they go on together", (): void => {
    const { gains } = gainsOf({ type: "solid", rebound: 0 });
    near(gains.get(0)!, -3, EXACT, "half of the momentum");
    near(gains.get(1)!, 3, EXACT, "the other half");
  });

  test("one that goes on as before gives twice its speed and gains nothing", (): void => {
    const { gains } = gainsOf({ type: "solid", rebound: 1, moves: "b" });
    assert.equal(gains.has(0), false);
    near(gains.get(1)!, 12, EXACT, "2 kg from rest to 6 m/s");
  });

  test("a stated departure is given, and a strike that would give another one is a warning", (): void => {
    const lands: IAutoMovieStagingGoal = goalOnPlace("there", atMoment("lands"), onBody("block"), { x: 4, y: 0, z: 0 });
    playBlow({ law: ELASTIC, leaves: [4, 0, 0], more: [lands] }, (timed, pieces) => {
      const found = impactsAt(timed, pieces, strikesAt(timed).get(1)!);
      const gain = found.value.gains.find(({ body }) => body === 1)!;
      near(gain.impulse.x, 2 * 4, 0.01, "2 kg over 4 m in a second");
      assert.equal(found.success, true);
      assert.deepEqual(findingsOf(found).map(({ kind, severity }) => [kind, severity]), [["missed", "warning"]]);
    });
  });

  test("an end that does not get there meets nothing", (): void => {
    const { met, gains } = gainsOf(ELASTIC, 0.1);
    assert.deepEqual([met, gains.size], [0, 0]);
  });

  test("the masses get it as pushes whose sum is nothing", (): void => {
    const pushes = playBlow({ law: ELASTIC }, (timed, pieces) => meetOutside(timed, pieces, EMPTY_OUTSIDE, 0).influences.pushes);
    assert.deepEqual(pushes.map(({ second }) => second), pushes.map(() => 1));
    assert.deepEqual([...new Set(pushes.map(({ body }) => body))].sort(), [0, 1]);
    near(pushes.reduce((sum, { impulse }) => sum + impulse.y, 0), 0, EXACT, "momentum of both");
    assert.equal(playBlow({}, (timed, pieces) => meetOutside(timed, pieces, EMPTY_OUTSIDE, 0)), EMPTY_OUTSIDE);
  });

  test("a push beside the centre turns the body", (): void => {
    const turnings = playBlow({ law: ELASTIC, site: "side" }, (timed, pieces) => struckTurnings(timed, pieces, 1));
    // A cube of 2 kg whose half side is 0.1 m, met 0.1 m beside its centre by another 2 kg.
    const inertia: number = (2 / 3) * (0.1 ** 2 + 0.1 ** 2);
    const push: number = (2 * 3) / (1 / 2 + 1 / 2 + 0.1 ** 2 / inertia);
    const { change, angular } = turnings.get(1)!;
    near(change.z, AutoMovieGeometryMath.degrees((0.1 * push) / inertia), 1e-3, "degrees per second about Z");
    assert.deepEqual([turnings.size, angular], [1, null]);
  });

  test("the motion tells it once, and not behind its end", (): void => {
    const eventsUntil = (end: number) => playBlow({ law: ELASTIC }, (timed, pieces) => eventsOfImpacts(timed, pieces, end));
    const [event, ...others] = eventsUntil(Infinity);
    assert.deepEqual([others.length, event!.kind, event!.second, [...event!.bodies]], [0, "impact", 1, [0, 1]]);
    near(event!.speed!, 3, EXACT, "closing speed");
    near(event!.normal!.y, 1, EXACT, "from the hand to the block");
    near(event!.impulse!.y, 6, EXACT, "push on the block");
    assert.deepEqual(eventsUntil(0.5), []);
  });
});

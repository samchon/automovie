import type {
  IAutoMovieFrameReference,
  IAutoMovieStaging,
  IAutoMovieStagingResult,
  IAutoMovieStagingStatement,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { AutoMovieKinematicsFrameReading } from "../../services/AutoMovieKinematicsFrameReading";
import { readFrameCurves } from "../curve-writing/readFrameCurves";
import { frameMotion } from "../frame-moving/frameMotion";
import { groundTracks } from "../frame-moving/groundTracks";
import type { ITimed } from "../leg-solving/ITimed";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { atMoment } from "../test/trial/atMoment";
import { cartWithout } from "../test/trial/cartWithout";
import { createDrive } from "../test/trial/createDrive";
import { goalOnPlace } from "../test/trial/goalOnPlace";
import { meetAt } from "../test/trial/meetAt";
import { near } from "../test/trial/near";
import { onBody } from "../test/trial/onBody";
import { spanOf } from "../test/trial/spanOf";
import { withTimed } from "../test/trial/withTimed";
import { groundMovement } from "./groundMovement";

const { distance } = TRIAL_SETTING.tolerance;

const valueOf = <Value>(result: IAutoMovieStagingResult<Value, unknown>): Value => {
  assert.ok(result.success, result.success ? "" : JSON.stringify(result.errors.map(({ segments, reason }) => ({ segments, reason }))));
  return result.value;
};

/** The cart steps aside from its way at half of the time. */
const EVADES: IAutoMovieStagingStatement = goalOnPlace("evades", atMoment("half"), onBody("cart"), { x: 1, y: 0, z: 2 });

/** The box meets a frame at half of the time. */
const reach = (within: IAutoMovieFrameReference, id: string = "reaches"): IAutoMovieStagingStatement => {
  const goal = goalOnPlace(id, atMoment("half"), onBody("box"), { x: 0, y: 0, z: 0 });
  return goal.aim.type === "frame" ? { ...goal, aim: { ...goal.aim, in: within } } : goal;
};

/** The crate stands on the cart at a place that the engine chooses. */
const RESTS: IAutoMovieStagingStatement = meetAt("rests", spanOf(atMoment("begin"), atMoment("end")), onBody("cart", "top"), onBody("crate", "under"), {
  hold: { x: { type: "rested" }, z: { type: "rested" }, turnY: { type: "rested" } },
});

/** The box goes from 1 m to 3 m beside a frame. */
const besides = (within: IAutoMovieFrameReference): IAutoMovieStagingStatement => ({
  type: "path", id: "besides", during: spanOf(atMoment("begin"), atMoment("end")), pace: { type: "eased" },
  course: { type: "points", frame: onBody("box"), in: within, attitude: { type: "free" }, points: [{ place: { x: 1, y: 0, z: 0 } }, { place: { x: 3, y: 0, z: 0 } }] },
});

/** The places of the cart, the crate and the box at half of the time, by the bases alone. */
const placesOf = (timed: ITimed): readonly (readonly [number, number, number])[] => {
  const { timed: own, movement } = valueOf(groundMovement(timed));
  const frames = [0, 1, 2].map((body) => ({
    type: "fixed" as const, body, link: 0, site: -1, transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  }));
  return valueOf(frameMotion(own, movement.pieces, frames, 2, "right")).map(({ at: { position: { x, y, z } } }) => [x, y, z] as const);
};

const nearPlace = (actual: readonly number[], expected: readonly number[], tolerance: number, label: string): void =>
  expected.forEach((value, axis) => near(actual[axis]!, value, tolerance, `${label}, axis ${axis}`));

describe("The movement that is stated by itself", (): void => {
  test("a ground reuses the whole silent plan but never another contact or clock", () => {
    withTimed(createDrive([RESTS]), (timed) => {
      let laid: number = 0;
      const passes = { ...timed.passes, layBase: (...args: Parameters<ITimed["passes"]["layBase"]>) => {
        ++laid;
        return timed.passes.layBase(...args);
      } };
      const replay: NonNullable<ITimed["replay"]> = { now: { targets: [], spans: [], folds: [] } };
      const first = valueOf(groundMovement({ ...timed, passes, replay }));
      assert.ok(laid > 0);
      const next = { ...timed, passes, replay: { before: replay.now, now: { targets: [], spans: [], folds: [] } } };
      laid = 0;
      const again = valueOf(groundMovement(next));
      assert.equal(laid, 0);
      assert.deepEqual(again.movement, first.movement);
      const silent = new Set([timed.staging.statements.findIndex(({ statement }) => statement.id === "rests")]);
      assert.ok(!silent.has(-1));
      const changed = valueOf(groundMovement(next, silent));
      assert.ok(laid > 0);
      assert.deepEqual(changed.movement, valueOf(groundMovement(timed, silent)).movement);
      const seconds = timed.schedule.seconds.slice();
      seconds[1] = seconds[1]! + 1;
      laid = 0;
      const retimed = { ...next, schedule: { ...timed.schedule, seconds } };
      const result = valueOf(groundMovement(retimed));
      assert.ok(laid > 0);
      assert.deepEqual(result.movement, valueOf(groundMovement({ ...retimed, replay: undefined })).movement);
    });
  });

  test("no wish counts in it", (): void => {
    const [cart, , box] = withTimed(createDrive([EVADES, reach(onBody("cart"))]), placesOf);
    nearPlace(cart!, [0, 0, 2], distance, "the cart on its way");
    nearPlace(box!, [1, 0, 0], distance, "the box where it begins");
  });

  test("a contact gets a place of its own there, and what is held goes along", (): void => {
    withTimed(createDrive([RESTS]), (timed) => {
      nearPlace(placesOf(timed)[1]!, [0.02, 0.2, 2], 2 * distance, "the crate on the cart");
      const { timed: own } = valueOf(groundMovement(timed));
      const holdOf = ({ staging }: ITimed): string | undefined => {
        const { statement } = staging.statements[4]!;
        return statement.type === "relation" ? statement.hold?.x?.type : undefined;
      };
      assert.deepEqual([holdOf(own), holdOf(timed)], ["held", "rested"]);
    });
  });

  test("a way that is stated in this very movement is an ordinary one", (): void => {
    const [, , box] = withTimed(createDrive([besides(cartWithout())]), placesOf);
    nearPlace(box!, [2, 0, 2], distance, "the box beside the cart");
  });

  test("the seconds are those of the staging", (): void => {
    withTimed(createDrive([besides(cartWithout())]), (timed) => {
      assert.equal(valueOf(groundMovement(timed)).timed.schedule.seconds, timed.schedule.seconds);
    });
  });
});

describe("Frames that are read from what is stated by itself", (): void => {
  const tracksOf = (staging: IAutoMovieStaging): readonly AutoMovieKinematicsFrameReading.ITrack[] => withTimed(staging, groundTracks);
  const placeAt = ({ place, attitude }: AutoMovieKinematicsFrameReading.ITrack, second: number): readonly number[] => {
    const { x, y, z } = readFrameCurves(place, attitude, second, "right").at.position;
    return [x, y, z];
  };

  test("each is written once, over the time in which it is read", (): void => {
    const [track, ...others] = tracksOf(createDrive([EVADES, reach(cartWithout()), reach(cartWithout(), "again"), besides(cartWithout())]));
    assert.ok(track !== undefined && others.length === 0);
    assert.deepEqual(track.interval, { start: 0, end: 4 });
    for (const [second, z] of [[0, 0], [2, 2]] as const) nearPlace(placeAt(track, second), [0, 0, z], distance / 8, `the cart at ${second} s`);
    // Every moment is a knot, so a wish there reads the place itself.
    assert.ok([...track.place.times].includes(2));
  });

  test("one that a single moment reads stands at that second", (): void => {
    const [track] = tracksOf(createDrive([EVADES, reach(cartWithout())]));
    assert.ok(track !== undefined);
    assert.deepEqual(track.interval, { start: 2, end: 2 });
    nearPlace(placeAt(track, 2), [0, 0, 2], distance / 8, "the cart");
  });

  test("one that a contact at a free second goes to is written from the leaving to the last arrival", (): void => {
    const goal = goalOnPlace("reaches", atMoment("met"), onBody("box"), { x: 0, y: 0, z: 0 });
    assert.ok(goal.aim.type === "frame");
    const [track, ...others] = tracksOf(createDrive([
      {
        type: "instant", id: "met",
        bounds: [{
          after: atMoment("begin"), least: 0.01, most: 1.5,
          prefers: { type: "reach", frame: onBody("box"), to: cartWithout(), distance: 3, seconds: 1, power: 1 },
        }],
      },
      { ...goal, aim: { ...goal.aim, in: cartWithout() } },
    ]));
    assert.ok(track !== undefined && others.length === 0);
    // The last arrival lies before half of the time, which is the first moment behind it.
    assert.deepEqual(track.interval, { start: 0, end: 2 });
  });

  test("one that leaves out statements is where the bases and the ways of the others bring its body", (): void => {
    for (const [silent, z] of [[["evades"], 2], [["drives"], 0], [["drives", "evades"], 0]] as const) {
      const [track, ...others] = tracksOf(createDrive([EVADES, reach(cartWithout(silent))]));
      assert.ok(track !== undefined && others.length === 0);
      nearPlace(placeAt(track, 2), [0, 0, z], distance / 8, `the cart without ${silent.join(" and ")}`);
    }
  });

  test("a way in such a movement that lies in one without more statements goes beside that one", (): void => {
    const goal = goalOnPlace("follows", atMoment("half"), onBody("crate"), { x: 0, y: 0, z: 0 });
    assert.ok(goal.aim.type === "frame");
    const within: IAutoMovieFrameReference = { type: "base", frame: onBody("box"), without: ["evades"] };
    const tracks = tracksOf(createDrive([EVADES, besides(cartWithout(["drives"])), { ...goal, aim: { ...goal.aim, in: within } }]));
    assert.equal(tracks.length, 2);
    const box = tracks.find(({ interval }) => interval.start === interval.end);
    assert.ok(box !== undefined);
    // The box is 2 m beside a cart that nobody drives, and not beside the one that is on its way.
    nearPlace(placeAt(box, 2), [2, 0, 0], distance, "the box");
  });

  test("no other frame has one", (): void => {
    assert.deepEqual(tracksOf(createDrive([EVADES, reach(onBody("cart")), reach(TRIAL_WORLD, "stays")])), []);
  });
});

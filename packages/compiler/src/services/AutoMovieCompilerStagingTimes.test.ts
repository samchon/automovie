import type { IAutoMovieRig, IAutoMovieStaging, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { createDatabase } from "../internal/database";
import { read } from "../internal/test/read";
import { atMoment } from "../internal/test/trial/atMoment";
import { createBarLink } from "../internal/test/trial/createBarLink";
import { createBlockRig } from "../internal/test/trial/createBlockRig";
import { createTrialReader } from "../internal/test/trial/createTrialReader";
import { momentAt } from "../internal/test/trial/momentAt";
import { near } from "../internal/test/trial/near";
import { onBody } from "../internal/test/trial/onBody";
import { placeBody } from "../internal/test/trial/placeBody";
import { spanOf } from "../internal/test/trial/spanOf";
import { TRIAL_LOCATION } from "../internal/test/trial/TRIAL_LOCATION";
import { TRIAL_ORIGIN } from "../internal/test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../internal/test/trial/TRIAL_SETTING";
import { TRIAL_WORLD } from "../internal/test/trial/TRIAL_WORLD";
import { within } from "../internal/test/trial/within";
import { AutoMovieCompilerRecording } from "./AutoMovieCompilerRecording";
import { AutoMovieCompilerStagingCompilation } from "./AutoMovieCompilerStagingCompilation";

/*
 * Times of whole stagings. Every expected number follows from the declared limits and
 * seconds by hand.
 */

/** A leaf on an upright hinge that turns 30 degrees per second and gains 60 in a second. */
const DOOR: IAutoMovieRig = {
  type: "rig", id: "door", location: TRIAL_LOCATION,
  materials: [{ id: "wood", friction: 0.5, restitution: 0, compliance: 0, damping: 0 }],
  links: ["frame", "leaf"].map((id) => createBarLink({
    id, material: "wood", from: { x: 0, y: 1, z: id === "frame" ? -0.2 : 0 }, to: { x: 0, y: 1, z: id === "frame" ? 0 : 0.9 },
    radius: 0.03, mass: 20, centre: 0.5, gyration: 0.3,
  })),
  joints: [{
    id: "hinge", parent: "frame", child: "leaf", frame: TRIAL_ORIGIN,
    motion: { type: "axes", axes: [{
      id: "turn", motion: "turn", direction: { x: 0, y: 1, z: 0 }, range: { least: 0, most: 120 }, rest: 0, speed: 30, acceleration: 60,
    }] },
  }],
};

/** The door is opened by 90 degrees as fast as its hinge allows, or until a stated second. */
const createDoor = (second: number | null): IAutoMovieStaging => ({
  ...TRIAL_SETTING, id: "door-opens", end: atMoment("open"),
  bodies: [placeBody("door", DOOR, {}, true)],
  statements: [
    momentAt("begin", 0),
    second === null
      ? { type: "instant", id: "open", location: TRIAL_LOCATION, bounds: [{ after: atMoment("begin"), least: 0 }] }
      : momentAt("open", second),
    {
      type: "keys", id: "opens", location: TRIAL_LOCATION, body: "door", pace: { type: "fastest" },
      keys: [
        { at: atMoment("begin"), values: [{ of: "hinge", axis: "turn", value: 0, rate: 0 }] },
        { at: atMoment("open"), values: [{ of: "hinge", axis: "turn", value: 90, rate: 0 }] },
      ],
    },
  ],
});

/** One block that goes along places from the begin to the end. */
const createRide = (
  id: string, end: number, points: readonly { readonly z: number; readonly at?: string }[], moments: Record<string, number>, pace: "keyed" | "eased",
): IAutoMovieStaging => {
  const place = (z: number): IAutoMovieVector3 => ({ x: 0, y: 0, z });
  return {
    ...TRIAL_SETTING, id, end: atMoment("end"),
    bodies: [placeBody(id, createBlockRig({ id, half: { x: 1, y: 1, z: 1 }, mass: 1000, sites: [] }), {}, true)],
    statements: [
      momentAt("begin", 0), momentAt("end", end), ...Object.entries(moments).map(([name, second]) => momentAt(name, second)),
      {
        type: "path", id: "ride", location: TRIAL_LOCATION, during: spanOf(atMoment("begin"), atMoment("end")), pace: { type: pace },
        course: {
          type: "points", frame: onBody(id), in: TRIAL_WORLD, attitude: { type: "free" },
          points: points.map(({ z, at }) => ({ place: place(z), ...(at === undefined ? {} : { at: atMoment(at) }) })),
        },
      },
    ],
  };
};

describe("Times of a staging", (): void => {
  // Both tests of the door wait for the compilation of rows of wanted values.
  test("a door opens in the least time that its hinge allows", (): void => {
    const reader = createTrialReader(createDoor(null));
    // Half a second up to 30 degrees per second, 75 degrees at that speed, half a second down.
    near(reader.end, 3.5, 0.002, "open");
    for (const [second, angle] of [[0.5, 7.5], [1.75, 45], [3, 82.5], [3.5, 90]] as const)
      near(reader.value("door", "hinge.turn", Math.min(second, reader.end)), angle, 0.1, `angle at ${second}`);
    for (const second of within(0, reader.end, 500))
      assert.ok(Math.abs(reader.rate("door", "hinge.turn", second)) <= 30 * (1 + 1e-6), `the hinge is too fast at ${second}`);
  });

  test("a door that shall open in less time is refused with the seconds that it needs", (): void => {
    const db = createDatabase();
    const run = AutoMovieCompilerStagingCompilation.install({
      records: AutoMovieCompilerRecording.create({ registry: db }),
      rig: () => { throw new Error("Every body states its rig in place."); },
    });
    const compiled = read(db, (context) => run(context, { staging: createDoor(3) }));
    db.close();
    assert.ok(!compiled.success);
    assert.ok(compiled.errors.some(({ reason, expected }) => /\b3\.5\d* s/.test(`${reason} ${expected}`)), "3.5 s are named");
  });

  test("a train that is at one place at two seconds stands there between them", (): void => {
    const reader = createTrialReader(createRide(
      "train", 30, [{ z: 0 }, { z: 200, at: "arrives" }, { z: 200, at: "leaves" }, { z: 400 }], { arrives: 10, leaves: 20 }, "keyed",
    ));
    const along = (second: number): number => reader.frame("train", null, second).position.z;
    for (const second of [10, ...within(10, 20, 100), 20]) near(along(second), 200, 0.005, `the train stands at ${second}`);
    for (const [from, to] of [[0, 10], [20, 30]] as const) {
      const places: readonly number[] = [from, ...within(from, to, 200), to].map(along);
      assert.ok(places.every((place, at) => at === 0 || place >= (places[at - 1] ?? 0) - 1e-9), "it never goes back");
    }
    near(along(0), 0, 0.005, "begin");
    near(along(30), 400, 0.005, "end");
  });

  test("a load that is set down is fastest half way and rests at both ends", (): void => {
    const reader = createTrialReader(createRide("load", 0.8, [{ z: 0 }, { z: 0.4 }], {}, "eased"));
    const along = (second: number): number => reader.frame("load", null, second).position.z;
    const speed = (second: number): number => (along(second + 0.001) - along(second - 0.001)) / 0.002;
    near(along(0.4), 0.2, 0.005, "half the way at half the time");
    // The bell of least change of acceleration has 15 / 8 of the mean speed at its top, and that of three cubics up to 3 % less.
    const top: number = Math.max(...within(0.01, 0.79, 200).map(speed));
    assert.ok(top >= 0.97 * (15 / 8) * 0.5 && top <= (15 / 8) * 0.5, `top speed ${top}`);
    assert.ok(speed(0.002) < 0.01 && speed(0.798) < 0.01, "it rests at both ends");
  });
});

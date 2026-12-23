import type {
  IAutoMovieFrameReference,
  IAutoMovieStagedMotion,
  IAutoMovieStaging,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { EXCAVATOR_DIGS_STAGING } from "../internal/test/EXCAVATOR_DIGS_STAGING";
import { HORSE_TROTS_STAGING } from "../internal/test/HORSE_TROTS_STAGING";
import { PERSON_LIFTS_STAGING } from "../internal/test/PERSON_LIFTS_STAGING";
import { acceptStaged } from "../internal/test/acceptStaged";
import { refuseStaged } from "../internal/test/refuseStaged";
import { writeRest } from "../internal/test/writeRest";
import { AutoMovieKinematicsFramePlaying } from "./AutoMovieKinematicsFramePlaying";
import { AutoMovieKinematicsMotionPlaying } from "./AutoMovieKinematicsMotionPlaying";

describe("Following frames of a motion", (): void => {
  test("a site is where the whole body has it", (): void => {
    const cases: readonly (readonly [staging: IAutoMovieStaging, body: string, link: string])[] = [
      [PERSON_LIFTS_STAGING, "person", "left-foot"], [HORSE_TROTS_STAGING, "horse", "fore-left-lower"], [EXCAVATOR_DIGS_STAGING, "excavator", "bucket"],
    ];
    for (const [declared, body, link] of cases) {
      const motion: IAutoMovieStagedMotion = acceptStaged(writeRest(declared, 4));
      const [frame] = acceptStaged(AutoMovieKinematicsFramePlaying.prepare({ motion, frames: [{ type: "body", body, frame: link }] })).read({ second: 1.3 });
      const number: number = motion.bodies.findIndex((one) => one.id === body);
      const whole = acceptStaged(AutoMovieKinematicsMotionPlaying.prepare({ motion })).read({ second: 1.3 }).bodies[number];
      const first: number = 7 * (motion.bodies[number]?.rig.links.findIndex((one) => one.id === link) ?? -1);
      assert.ok(frame && whole?.type === "present");
      assert.ok(Math.abs(frame.at.position.x - (whole.frames[first] ?? 0)) < 1e-9);
      assert.ok(Math.abs(frame.at.position.y - (whole.frames[first + 1] ?? 0)) < 1e-9);
      assert.ok(Math.abs(frame.at.position.z - (whole.frames[first + 2] ?? 0)) < 1e-9);
    }
  });

  test("a frame between two others is their mean", (): void => {
    const motion: IAutoMovieStagedMotion = acceptStaged(writeRest(EXCAVATOR_DIGS_STAGING, 4));
    const track = (side: string): IAutoMovieFrameReference => ({ type: "body", body: "excavator", frame: `track-${side}` });
    const members = [{ frame: track("left"), weight: 3 }, { frame: track("right"), weight: 1 }];
    const [frame] = acceptStaged(AutoMovieKinematicsFramePlaying.prepare({ motion, frames: [{ type: "between", members }] })).read({ second: 0 });
    assert.ok(Math.abs((frame?.at.position.x ?? 0) - 0.5) < 1e-9);
  });

  test("an unknown site is refused by name", (): void => {
    const motion: IAutoMovieStagedMotion = acceptStaged(writeRest(EXCAVATOR_DIGS_STAGING, 4));
    const errors = refuseStaged(AutoMovieKinematicsFramePlaying.prepare({ motion, frames: [{ type: "body", body: "excavator", frame: "no-site" }] }));
    assert.ok(errors[0]?.reason.includes("no-site"));
  });
});

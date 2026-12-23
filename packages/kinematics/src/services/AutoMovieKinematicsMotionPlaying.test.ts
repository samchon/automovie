import type {
  IAutoMovieCompilerReader,
  IAutoMovieResolvedStaging,
  IAutoMovieStagedMotion,
  IAutoMovieStagedSample,
  IAutoMovieStaging,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { EXCAVATOR_DIGS_STAGING } from "../internal/test/EXCAVATOR_DIGS_STAGING";
import { HORSE_TROTS_STAGING } from "../internal/test/HORSE_TROTS_STAGING";
import { PERSON_LIFTS_STAGING } from "../internal/test/PERSON_LIFTS_STAGING";
import { acceptStaged } from "../internal/test/acceptStaged";
import { readStaged } from "../internal/test/readStaged";
import { refuseStaged } from "../internal/test/refuseStaged";
import { writeRest } from "../internal/test/writeRest";
import { AutoMovieKinematicsMotionPlaying } from "./AutoMovieKinematicsMotionPlaying";
import { AutoMovieKinematicsTreeSweep } from "./AutoMovieKinematicsTreeSweep";

describe("Playing a motion", (): void => {
  const reader = (declared: IAutoMovieStaging): IAutoMovieCompilerReader<AutoMovieKinematicsMotionPlaying.IRead, IAutoMovieStagedSample> =>
    acceptStaged(AutoMovieKinematicsMotionPlaying.prepare({ motion: acceptStaged(writeRest(declared, 4)) }));

  test("a state depends on its second and not on what was read before", (): void => {
    for (const declared of [PERSON_LIFTS_STAGING, HORSE_TROTS_STAGING, EXCAVATOR_DIGS_STAGING]) {
      const requests = [3.1, 0.2, 2.5, 0.2].map((second) => ({ second, rates: true }));
      const [ahead, back] = [reader(declared), reader(declared)];
      const first = requests.map((request) => ahead.read(request));
      const second = [...requests].reverse().map((request) => back.read(request)).reverse();
      assert.deepEqual(first, second);
      assert.deepEqual(ahead.batch(requests), first);
    }
  });

  test("the links stand where one pass over the tree puts them", (): void => {
    const staging: IAutoMovieResolvedStaging = acceptStaged(readStaged(HORSE_TROTS_STAGING));
    const rig = staging.bodies[1]?.rig;
    const root = HORSE_TROTS_STAGING.bodies[1]?.start?.place;
    assert.ok(rig && root);
    const { frames } = acceptStaged(AutoMovieKinematicsTreeSweep.sweep({
      rig, want: {}, pose: { body: 1, root, values: Float64Array.from(rig.coordinates, (one) => one.rest), velocity: null, rates: null },
    }));
    const body = reader(HORSE_TROTS_STAGING).read({ second: 1 }).bodies[1];
    assert.ok(body?.type === "present");
    body.frames.forEach((value, index) => assert.ok(Math.abs(value - (frames[index] ?? 0)) < 1e-9));
  });

  test("a second outside the motion gives its nearest end", (): void => {
    const player = reader(EXCAVATOR_DIGS_STAGING);
    const frames = (second: number, side: "left" | "right" = "right"): readonly number[] => {
      const body = player.read({ second, side }).bodies[1];
      return body?.type === "present" ? [...body.frames] : [];
    };
    assert.deepEqual(frames(-1), frames(0));
    assert.deepEqual(frames(9), frames(4, "left"));
  });

  test("a motion whose numbers point nowhere is refused", (): void => {
    const motion: IAutoMovieStagedMotion = acceptStaged(writeRest(EXCAVATOR_DIGS_STAGING, 4));
    refuseStaged(AutoMovieKinematicsMotionPlaying.prepare({ motion: { ...motion, curves: [] } }));
  });
});

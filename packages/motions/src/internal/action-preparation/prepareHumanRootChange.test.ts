import { AutoMovieEngineFilmTolerance } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedTrack,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { before, test } from "node:test";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { prepareReadPreparedVector } from "../prepared-track-sampling/prepareReadPreparedVector";
import type { IHumanChangeKey } from "../prepared-tracks/IHumanChangeKey";
import { prepareHumanRootChange } from "./prepareHumanRootChange";

let rest: IAutoMovieMotionHumanPosture;
before(async (): Promise<void> => {
  rest = motionActionContext(await humanFixtureBody("m-average"), {}).entry.posture;
});

/** Stop keys from the rest posture to a changed one at 0 s and 1 s. */
function keys(changed: IAutoMovieMotionHumanPosture): IHumanChangeKey[] {
  return [
    { type: "stop", time: 0, beneath: rest, changed: rest },
    { type: "stop", time: 1, beneath: rest, changed },
  ];
}

/** The rest posture with its root moved along x. */
function moved(x: number): IAutoMovieMotionHumanPosture {
  return { ...rest, root: { ...rest.root, x: rest.root.x + x } };
}

test("adds no track when nothing changes beyond the refinement tolerance", () => {
  assert.deepEqual(prepareHumanRootChange(keys(rest), 0, 1), []);
  assert.deepEqual(
    prepareHumanRootChange(keys(moved(AutoMovieEngineFilmTolerance.REFINEMENT / 2)), 0, 1),
    [],
  );
  assert.deepEqual(
    prepareHumanRootChange(
      keys({ ...rest, yaw: rest.yaw + AutoMovieEngineFilmTolerance.REFINEMENT_ANGLE / 2 }),
      0,
      1,
    ),
    [],
  );
});

test("adds the root's move over the beneath posture as an additive track", () => {
  const tracks: IAutoMovieMotionHumanPreparedTrack[] = prepareHumanRootChange(keys(moved(0.1)), 2, 3);
  assert.equal(tracks.length, 1);
  const track: IAutoMovieMotionHumanPreparedTrack | undefined = tracks[0];
  assert.ok(track !== undefined && track.type === "root");
  assert.equal(track.blend, "add");
  assert.equal(track.start, 2);
  assert.equal(track.end, 3);
  const read = prepareReadPreparedVector(track.position);
  assert.ok(Math.abs(read(0).x) < 1e-12);
  assert.ok(Math.abs(read(1).x - 0.1) < 1e-12, `${read(1).x}`);
});

test("adds a turn of the heading alone", () => {
  const tracks: IAutoMovieMotionHumanPreparedTrack[] = prepareHumanRootChange(
    keys({ ...rest, yaw: rest.yaw + 10 }),
    0,
    1,
  );
  assert.equal(tracks.length, 1);
  assert.equal(tracks[0]!.type, "root");
});

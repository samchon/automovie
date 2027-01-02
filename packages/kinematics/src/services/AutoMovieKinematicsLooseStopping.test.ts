import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsLooseStopping } from "./AutoMovieKinematicsLooseStopping";

test("stop retains only loose runs already ended at or before second without invoking simulation", (): void => {
  const endedRun: AutoMovieKinematicsLooseStopping.ILooseRun = {
    interval: { start: 0, end: 0.5 },
    findings: [],
    pieces: [],
    loose: [],
    loads: [],
    events: [],
    end: [],
    fits: "",
    parted: [],
    kept: [],
  };
  const activeRun: AutoMovieKinematicsLooseStopping.ILooseRun = {
    ...endedRun,
    interval: { start: 0.5, end: 1.5 },
  };
  const course: AutoMovieKinematicsLooseStopping.ILooseCourse = {
    bodies: Int32Array.of(0),
    leaders: new Int32Array(),
    members: "0:cloth",
    before: null,
    runs: [endedRun, activeRun],
    stopped: [],
  };
  const stopped = AutoMovieKinematicsLooseStopping.stop(
    {} as never,
    { pieces: [] },
    [course],
    [],
    0.5,
    null,
  );
  assert.equal(stopped.length, 1);
  assert.deepEqual(stopped[0]?.stopped, [endedRun]);
});

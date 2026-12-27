import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsPoseSolve } from "../../services/AutoMovieKinematicsPoseSolve";
import { askPose } from "../test/askPose";
import { drawChain } from "../test/drawChain";
import { stateBodies } from "../test/stateBodies";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { momentAt } from "../test/trial/momentAt";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { timeStaging } from "../test/trial/timeStaging";
import { wishFrame } from "../test/wishFrame";
import { replayLoads } from "./replayLoads";

test("a changed load reaches a follower and its reader but no independent step", (): void => {
  const rig = drawChain("arm", [{ length: 0.5 }, { length: 0.5 }]);
  const ids = ["a", "b", "c", "d"];
  const timed = timeStaging({
    ...TRIAL_SETTING, id: "loads", end: atMoment("end"),
    bodies: ids.map((id) => placeBody(id, rig, {}, true)),
    statements: [momentAt("start", 0), momentAt("end", 1)],
  });
  const steps = ids.map((_, body) => ({
    stretches: [{ body, from: 0, to: 1 }], runs: [],
    after: Int32Array.from([[], [0], [], [1]][body]!),
  }));
  const question = askPose(stateBodies({
    bodies: [{ rig, fixed: true, values: [{ of: "joint-1", value: 20 }, { of: "joint-2", value: 40 }] }],
    statements: [wishFrame({ id: "up", of: onBody("arm", "tip"), hold: { y: 0.8 } })],
  }));
  const calls: string[] = [];
  const replay = replayLoads((unit, asked) => {
    calls.push(unit);
    return AutoMovieKinematicsPoseSolve.solve(asked);
  });
  const ask = (changed: boolean) => ids.map((id, step) => {
    replay.enter(step);
    return replay.solvePose(id, changed && id === "c" ? { ...question, guess: question.near } : question);
  });
  const first = ask(false);
  assert.ok(first.every((answer) => answer.success && answer.value.stopped === "settled"));
  replay.restart({ ...timed, steps }, { masses: [] }, [0]);
  assert.deepEqual(ids.map((_, step) => replay.independent(step)), [false, false, true, false]);
  calls.length = 0;
  assert.deepEqual(ask(false), first);
  assert.deepEqual(calls, ["a", "b", "d"]);
  calls.length = 0;
  ask(true);
  assert.deepEqual(calls, ids);
  calls.length = 0;
  replay.enter(2);
  replay.solvePose("c", { ...question, reach: {
    from: question.near, over: 1, other: { from: question.near, over: 2 }, jointsOnly: true,
  } });
  replay.enter(2);
  replay.solvePose("other", question);
  assert.deepEqual(calls, ["c", "other"]);
});

import type { IAutoMovieResolvedPose } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsPoseSolve } from "../../services/AutoMovieKinematicsPoseSolve";
import type { IReplay } from "../span-recalling/IReplay";
import { askPose } from "../test/askPose";
import { drawChain } from "../test/drawChain";
import { stateBodies } from "../test/stateBodies";
import { onBody } from "../test/trial/onBody";
import { wishFrame } from "../test/wishFrame";
import { recallPoses } from "./recallPoses";

const ask = (id: string, height: number, values: readonly number[], turn?: number): AutoMovieKinematicsPoseSolve.IProps => {
  const stated = stateBodies({
    bodies: [{ rig: drawChain("arm", [{ length: 0.5 }, { length: 0.5 }]), fixed: true, values: values.map((value, index) => ({ of: `joint-${index + 1}`, value })) }],
    statements: [wishFrame({ id, of: onBody("arm", "tip"), hold: { y: height, ...(turn === undefined ? {} : { turnX: turn }) } })],
  });
  return askPose(stated, { rounds: 20 });
};

test("a question that is asked once more from elsewhere begins at the answer it had", (): void => {
  const asked: AutoMovieKinematicsPoseSolve.IProps[] = [];
  const answers: IAutoMovieResolvedPose[] = [];
  const { solvePose } = recallPoses({
    solvePose: (_unit, props) => {
      asked.push(props);
      const solved = AutoMovieKinematicsPoseSolve.solve(props);
      answers.push(solved.value!.pose);
      return solved;
    },
  });
  const formerOf = (unit: string, props: AutoMovieKinematicsPoseSolve.IProps): IAutoMovieResolvedPose | undefined => {
    solvePose(unit, props);
    return asked.at(-1)!.former;
  };
  assert.equal(formerOf("one", ask("up", 0.8, [20, 40])), undefined, "nothing was asked before");
  const [first] = answers;
  assert.equal(formerOf("one", ask("up", 0.8, [20, 40])), undefined, "the same words are the same question");
  assert.equal(formerOf("two", ask("up", 0.8, [21, 40])), undefined, "another name is another question");
  assert.equal(formerOf("one", { ...ask("up", 0.8, [21, 40]), rounds: 0 }), undefined, "nothing moves without a round");
  assert.deepEqual(formerOf("one", ask("up", 0.8, [21, 40])), first);
  assert.deepEqual(formerOf("one", ask("up", 0.8, [21, 40])), first, "the same words begin where they began, so they stay one question");
  assert.equal(formerOf("one", ask("down", 0.7, [22, 40])), undefined, "another statement is another question");
});

test("replaying repeated questions restores the last answer and rejects a changed input without partial writes", (): void => {
  const replay: IReplay = { now: { spans: [], targets: [], folds: [] } };
  const former: (IAutoMovieResolvedPose | undefined)[] = [];
  const { solvePose } = recallPoses({
    solvePose: (_unit, props) => {
      former.push(props.former);
      return AutoMovieKinematicsPoseSolve.solve(props);
    },
  }, replay);
  const a = ask("up", 0.8, [20, 40]);
  const b = ask("up", 0.8, [21, 40]);
  const poses = replay.poses!;
  poses.begin();
  const first = solvePose("one", a).value!.pose;
  solvePose("one", a);
  solvePose("one", b);
  solvePose("one", b);
  solvePose("two", a);
  const saved = poses.end();
  assert.deepEqual(former, [undefined, undefined, first, first, undefined]);
  assert.deepEqual(saved.map(({ unit, before }) => [unit, before]), [["one", undefined], ["two", undefined]]);
  const undo = saved.map(({ unit, before, after }) => ({ unit, before: after, after: before }));
  assert.ok(poses.restore(undo));
  assert.ok(poses.restore(saved));
  solvePose("one", b);
  assert.deepEqual(former.at(-1), first);
  assert.ok(poses.restore(undo));
  solvePose("two", b);
  assert.equal(poses.restore(saved), false);
  solvePose("one", a);
  assert.equal(former.at(-1), undefined);
});

test("an unsettled solve clears the guess and the whole recorded change can be rolled back", (): void => {
  const replay: IReplay = { now: { spans: [], targets: [], folds: [] } };
  const guesses: (IAutoMovieResolvedPose | undefined)[] = [];
  const { solvePose } = recallPoses({
    solvePose: (_, props) => {
      guesses.push(props.former);
      return AutoMovieKinematicsPoseSolve.solve(props);
    },
  }, replay);
  const a = ask("up", 0.8, [20, 40]);
  const b = ask("up", 0.8, [21, 40]);
  const first = solvePose("one", a).value!;
  assert.equal(first.stopped, "settled");
  replay.poses!.begin();
  // Height alone can settle in a single step. Keep the same one-round
  // request as a control and undo it before asking for a turn as well.
  const request = { ...ask("up", 0.37, [110, 130]), rounds: 1 };
  const height = solvePose("one", request);
  assert.deepEqual(height, AutoMovieKinematicsPoseSolve.solve({ ...request, former: first.pose }));
  const control = replay.poses!.end();
  assert.ok(replay.poses!.restore(control.map(({ unit, before, after }) => ({ unit, before: after, after: before }))));
  replay.poses!.begin();
  // A horizontal last link leaves the first hinge to supply all 0.37 m.
  const unfinished = solvePose("one", { ...ask("up", 0.37, [110, 130], -90), rounds: 1 });
  assert.deepEqual(guesses.at(-1), first.pose);
  assert.ok(unfinished.success);
  assert.equal(unfinished.value.rounds, 1);
  assert.equal(unfinished.value.stopped, "rounds");
  const changes = replay.poses!.end();
  assert.equal(changes[0]!.after, undefined);
  assert.ok(replay.poses!.restore(changes.map(({ unit, before, after }) => ({ unit, before: after, after: before }))));
  solvePose("one", b);
  assert.deepEqual(guesses.at(-1), first.pose);
});

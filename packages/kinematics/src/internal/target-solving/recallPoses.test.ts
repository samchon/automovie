import type { IAutoMovieResolvedPose } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsPoseSolve } from "../../services/AutoMovieKinematicsPoseSolve";
import { askPose } from "../test/askPose";
import { drawChain } from "../test/drawChain";
import { stateBodies } from "../test/stateBodies";
import { onBody } from "../test/trial/onBody";
import { wishFrame } from "../test/wishFrame";
import { recallPoses } from "./recallPoses";

const ask = (id: string, height: number, values: readonly number[]): AutoMovieKinematicsPoseSolve.IProps => {
  const stated = stateBodies({
    bodies: [{ rig: drawChain("arm", [{ length: 0.5 }, { length: 0.5 }]), fixed: true, values: values.map((value, index) => ({ of: `joint-${index + 1}`, value })) }],
    statements: [wishFrame({ id, of: onBody("arm", "tip"), hold: { y: height } })],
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

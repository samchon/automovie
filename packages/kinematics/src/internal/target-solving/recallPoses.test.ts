import type { AutoMovieCompilerSide, IAutoMovieResolvedPose } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsPoseSolve } from "../../services/AutoMovieKinematicsPoseSolve";
import { AutoMovieKinematicsReach } from "../../services/AutoMovieKinematicsReach";
import { stagingFinding } from "../finding-placing/stagingFinding";
import type { IReplay } from "../span-recalling/IReplay";
import { askPose } from "../test/askPose";
import { drawChain } from "../test/drawChain";
import { stateBodies } from "../test/stateBodies";
import { atMoment } from "../test/trial/atMoment";
import { onBody } from "../test/trial/onBody";
import { wishFrame } from "../test/wishFrame";
import type { IPoseHistory } from "./IPoseHistory";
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

/** Start another play with only the completed component records from the preceding one. */
function component(
  props: AutoMovieKinematicsPoseSolve.IProps,
  previous?: readonly IPoseHistory.IChange[],
  second = 1,
  side: AutoMovieCompilerSide = "right",
  mode: "solve" | "warning" | "failure" = "solve",
) {
  const replay: IReplay = { now: { spans: [], targets: [], folds: [] } };
  let calls = 0;
  const { solvePose } = recallPoses({
    solvePose: (_unit, request) => {
      ++calls;
      if (mode === "solve") return AutoMovieKinematicsPoseSolve.solve(request);
      const finding = stagingFinding({
        kind: "missing", severity: "warning", segments: [], value: null, expected: "A pose",
        reason: "The trial reported a finding.", fix: "Read the trial inputs.",
      });
      const { value } = AutoMovieKinematicsPoseSolve.solve(request);
      if (mode === "failure")
        return { success: false, value, errors: [{ ...finding, severity: "error" }] };
      return { success: true, value, warnings: [finding] };
    },
  }, replay);
  const poses = replay.poses!;
  poses.begin(previous);
  const result = poses.component!(second, side, () => solvePose("arm", props));
  return { calls, result, changes: poses.end() };
}

test("only equal narrowed questions at the same actual second and side reuse a settled pose", () => {
  const request = ask("up", 0.8, [20, 40]);
  const cold = component(request);
  assert.equal(cold.result.value?.stopped, "settled");
  assert.equal(cold.calls, 1);
  const same = component(ask("up", 0.8, [20, 40]), cold.changes);
  assert.equal(same.calls, 0);
  assert.deepEqual(same.result, cold.result);
  assert.deepEqual(same.changes, cold.changes);
  assert.equal(component(request, same.changes, 2).calls, 1);
  assert.equal(component(request, same.changes, 1, "left").calls, 1);
  const reach = { from: request.near, over: 1, other: { from: request.near, over: 1 } };
  const altered: AutoMovieKinematicsPoseSolve.IProps[] = [
    ask("up", 0.8, [21, 40]),
    ask("up", 0.7, [20, 40]),
    { ...request, costs: Float64Array.of(2, 1) },
    { ...request, guess: request.near },
    { ...request, former: request.near },
    { ...request, reach },
    { ...request, rounds: 0 },
    { ...request, second: -0 },
    { ...request, boundReach: (asked) => AutoMovieKinematicsReach.bound(asked) },
  ];
  for (const changed of altered) {
    const next = component(changed, cold.changes);
    assert.equal(next.calls, 1);
    assert.deepEqual(next.result, AutoMovieKinematicsPoseSolve.solve(changed));
  }
  const bounded = component({ ...request, reach });
  const retimed = { ...request, reach: { ...reach, other: { ...reach.other, over: 2 } } };
  assert.equal(component(retimed, bounded.changes).calls, 1);
});

test("a component retries after a diagnostic, failure or unfinished iteration", () => {
  const request = ask("up", 0.8, [20, 40]);
  for (const mode of ["warning", "failure"] as const) {
    const first = component(request, undefined, 1, "right", mode);
    assert.equal(first.result.success, mode === "warning");
    assert.deepEqual(first.changes[0]!.components, [null]);
    assert.equal(first.changes[0]!.after, undefined);
    const retry = component(request, first.changes);
    assert.equal(retry.calls, 1);
    assert.deepEqual(retry.result, AutoMovieKinematicsPoseSolve.solve(request));
    assert.equal(component(request, retry.changes).calls, 0);
  }
  const unfinished = { ...ask("up", 0.37, [110, 130], -90), rounds: 1 };
  const first = component(unfinished);
  assert.equal(first.result.value?.stopped, "rounds");
  assert.equal(component(unfinished, first.changes).calls, 1);
});

test("a component compares the starting pose selected by an earlier question in this play", () => {
  const first = ask("up", 0.8, [20, 40]);
  const second = ask("up", 0.8, [21, 40]);
  const run = (initial: AutoMovieKinematicsPoseSolve.IProps, previous?: readonly IPoseHistory.IChange[]) => {
    const replay: IReplay = { now: { spans: [], targets: [], folds: [] } };
    const actual: AutoMovieKinematicsPoseSolve.IProps[] = [];
    const { solvePose } = recallPoses({
      solvePose: (_, props) => {
        actual.push(props);
        return AutoMovieKinematicsPoseSolve.solve(props);
      },
    }, replay);
    solvePose("arm", initial);
    const poses = replay.poses!;
    poses.begin(previous);
    const answer = poses.component!(1, "right", () => solvePose("arm", second));
    return { actual, answer, changes: poses.end() };
  };
  const prior = run(first);
  assert.ok(prior.actual[1]!.former);
  const same = run(first, prior.changes);
  assert.equal(same.actual.length, 1);
  assert.deepEqual(same.answer, prior.answer);
  const changed = run(second, prior.changes);
  assert.equal(changed.actual.length, 2);
  assert.equal(changed.actual[1]!.former, undefined);
  assert.deepEqual(changed.answer, run(second).answer);
});

test("a repeated component name keeps each occurrence and restores the enclosing side after an interruption", () => {
  const request = ask("up", 0.8, [20, 40]);
  const run = (middle: number, saved?: readonly IPoseHistory.IChange[]) => {
    const replay: IReplay = { now: { spans: [], targets: [], folds: [] } };
    const calls: number[] = [];
    let occurrence = 0;
    const { solvePose } = recallPoses({
      solvePose: (_unit, props) => {
        calls.push(occurrence);
        return AutoMovieKinematicsPoseSolve.solve(props);
      },
    }, replay);
    const poses = replay.poses!;
    poses.begin(saved);
    const solve = () => {
      ++occurrence;
      return solvePose("arm", request);
    };
    const answers = poses.component!(1, "left", () => {
      const first = solve();
      const next = poses.component!(middle, "right", solve);
      assert.throws(() => poses.component!(2, "right", () => { throw new Error("interrupted"); }), /interrupted/);
      return [first, next, solve()];
    });
    return { answers, calls, changes: poses.end() };
  };
  const cold = run(1);
  assert.deepEqual(cold.calls, [1, 2, 3]);
  assert.deepEqual(cold.changes[0]!.components!.map((one) => one?.side), ["left", "right", "left"]);
  const changed = run(2, cold.changes);
  assert.deepEqual(changed.calls, [2]);
  assert.deepEqual(changed.answers, cold.answers);
  assert.deepEqual(run(2, changed.changes).calls, []);
});

test("a component ignores edits to unrelated statements while recomputing on referenced or active holding relations", () => {
  const stated = stateBodies({
    bodies: [
      { rig: drawChain("arm", [{ length: 0.5 }, { length: 0.5 }]), fixed: true, values: [{ of: "joint-1", value: 20 }, { of: "joint-2", value: 40 }] },
      { rig: drawChain("other", [{ length: 0.5 }]), fixed: false },
    ],
    statements: [
      { type: "instant", id: "later", at: { type: "second", second: 2 } },
      { type: "instant", id: "end", at: { type: "second", second: 3 } },
      wishFrame({ id: "up", of: onBody("arm", "tip"), hold: { y: 0.8 } }),
      {
        type: "relation",
        id: "futureHold",
        during: { type: "interval", from: atMoment("later"), to: atMoment("end") },
        meet: "frames",
        a: { type: "offset", from: { type: "world" }, by: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
        b: onBody("other"),
        hold: {},
      },
      {
        type: "relation",
        id: "activeHold",
        during: { type: "interval", from: atMoment("start"), to: atMoment("end") },
        meet: "frames",
        a: { type: "offset", from: { type: "world" }, by: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
        b: onBody("other"),
        hold: {},
      },
    ],
  });
  const upIdx = stated.staging.statements.findIndex(({ statement }) => statement.id === "up");
  const futureIdx = stated.staging.statements.findIndex(({ statement }) => statement.id === "futureHold");
  const activeIdx = stated.staging.statements.findIndex(({ statement }) => statement.id === "activeHold");
  assert.ok(upIdx >= 0 && futureIdx >= 0 && activeIdx >= 0);

  const base = askPose(stated, {
    rounds: 20,
    second: 0,
    part: {
      unknowns: [{ body: 0, root: false, coordinates: Int32Array.of(0, 1) }],
      statements: Int32Array.of(upIdx),
      after: new Int32Array(),
    },
  });
  const cold = component(base, undefined, 0, "right");
  assert.equal(cold.calls, 1);

  const bumpFrameZ = (idx: number): AutoMovieKinematicsPoseSolve.IProps => ({
    ...base,
    staging: {
      ...base.staging,
      statements: base.staging.statements.map((one, i) => {
        if (i !== idx) return one;
        const f0 = one.frames[0]!;
        assert.equal(f0.type, "fixed");
        return {
          ...one,
          frames: [
            {
              ...f0,
              transform: {
                ...f0.transform,
                position: { ...f0.transform.position, z: f0.transform.position.z + 0.02 },
              },
            },
            ...one.frames.slice(1),
          ],
        };
      }),
    },
  });

  // Editing an unrelated future relation (not in part.statements and not active at second=0) reuses the component.
  const futureEdited = component(bumpFrameZ(futureIdx), cold.changes, 0, "right");
  assert.equal(futureEdited.calls, 0);
  assert.deepEqual(futureEdited.result, cold.result);

  // Editing an active holding relation at second=0 recomputes (holdingRelations sees it).
  const activeEdited = component(bumpFrameZ(activeIdx), cold.changes, 0, "right");
  assert.equal(activeEdited.calls, 1);
});

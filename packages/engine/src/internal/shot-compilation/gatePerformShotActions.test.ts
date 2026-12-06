import type {
  IAutoMovieActionCall,
  IAutoMovieEnginePerformShotGateContext,
  IAutoMovieVector3,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { gatePerformShotActions } from "./gatePerformShotActions";

// A staged world of one node, "ada", and two cameras. Only frame actions are
// used, so the stage-action gate never runs.
function run(actions: object[]) {
  const items: unknown[][] = [];
  const context = {
    base: "$input.actions",
    performance: { duration: 10 },
    nodeIds: new Set(["ada"]),
    cameraIds: new Set(["A", "B"]),
    nodePositions: new Map<string, IAutoMovieVector3>([["ada", { x: 0, y: 0, z: 2 }]]),
    formationPoints: new Map(),
    formationById: new Map(),
    out: { items, push: (...args: unknown[]): void => void items.push(args) },
  } as unknown as IAutoMovieEnginePerformShotGateContext;
  const plan = gatePerformShotActions(context, actions as IAutoMovieActionCall[]);
  return { plan, found: items.map((args) => args[1]) };
}

const frame = (actor: unknown, extra: object = {}): object => ({
  verb: "frame",
  actor,
  framing: "medium",
  move: "static",
  on: { kind: "node", node: "ada" },
  start: 0,
  duration: 2,
  ...extra,
});

describe("gatePerformShotActions", (): void => {
  test("the first framing camera goes live and each resolved frame is planned", (): void => {
    const actions = [frame("A"), frame("A", { start: 4 })];
    const { plan, found } = run(actions);
    assert.deepEqual(found, []);
    assert.equal(plan.liveCamera, "A");
    assert.deepEqual(plan.frames, [
      { action: actions[0], index: 0 },
      { action: actions[1], index: 1 },
    ]);
    assert.deepEqual(plan.stageActions, []);
  });

  test("a second camera is refused, because a take has one live camera", (): void => {
    const { plan, found } = run([frame("A"), frame("B", { start: 4 })]);
    assert.equal(plan.liveCamera, "A");
    assert.deepEqual(found, ["$input.actions[1].actor"]);
  });

  test("a frame actor must be exactly one staged camera", (): void => {
    assert.deepEqual(run([frame(["A"])]).found, ["$input.actions[0].actor"]);
    assert.deepEqual(run([frame("ada")]).found, ["$input.actions[0].actor"]);
  });

  test("lookahead belongs to a follow move and is nonnegative", (): void => {
    assert.deepEqual(run([frame("A", { lookahead: 0.5 })]).found, ["$input.actions[0].lookahead"]);
    assert.deepEqual(run([frame("A", { move: "follow", lookahead: -0.5 })]).found, [
      "$input.actions[0].lookahead",
    ]);
    assert.deepEqual(run([frame("A", { move: "follow", lookahead: 0 })]).found, []);
  });

  test("lens intents need a positive focal length and f-number", (): void => {
    assert.deepEqual(run([frame("A", { focalLength: 0, fNumber: -2 })]).found, [
      "$input.actions[0].focalLength",
      "$input.actions[0].fNumber",
    ]);
  });

  test("an unknown framing, move or unplaced subject is refused and not planned", (): void => {
    const { plan, found } = run([
      frame("A", { framing: "extreme", move: "dolly", on: { kind: "node", node: "bo" } }),
    ]);
    assert.deepEqual(found, ["$input.actions[0].framing", "$input.actions[0].move", "$input.actions[0].on"]);
    assert.deepEqual(plan.frames, []);
    assert.equal(plan.liveCamera, "A");
  });
});

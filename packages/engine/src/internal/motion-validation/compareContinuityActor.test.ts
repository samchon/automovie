import type { IAutoMovieBeatEndActorState } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieEngineViolationCollector } from "../validation-diagnostics/AutoMovieEngineViolationCollector";
import { compareContinuityActor } from "./compareContinuityActor";

function actor(
  x: number,
  facing: { x: number; y: number; z: number },
  mount: IAutoMovieBeatEndActorState["mount"] = null,
): IAutoMovieBeatEndActorState {
  return {
    node: "a",
    transform: {
      translation: { x, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
      scale: { x: 1, y: 1, z: 1 },
    },
    facing,
    pose: null,
    motion: null,
    time: 0,
    gaitPhase: null,
    rootVelocity: null,
    footPlants: null,
    mount,
  };
}

function compare(prev: IAutoMovieBeatEndActorState, open: IAutoMovieBeatEndActorState) {
  const collector = new AutoMovieEngineViolationCollector();
  compareContinuityActor(prev, open, "$p", { position: 0.05, facingDeg: 5 }, collector);
  return collector.items;
}

const AHEAD = { x: 0, y: 0, z: 1 };

describe("compareContinuityActor", (): void => {
  test("drift at the tolerance passes; beyond it warns with the overshoot", (): void => {
    assert.deepEqual(compare(actor(0, AHEAD), actor(0.05, AHEAD)), []);
    const [warning] = compare(actor(0, AHEAD), actor(0.25, AHEAD));
    assert.equal(warning?.severity, "warning");
    assert.equal(warning?.path, "$p.transform.translation");
    assert.ok(Math.abs((warning?.overshoot ?? 0) - 0.2) < 1e-12);
  });

  test("a facing turned past the tolerance warns with its excess degrees", (): void => {
    const [warning] = compare(actor(0, AHEAD), actor(0, { x: 1, y: 0, z: 0 }));
    assert.equal(warning?.path, "$p.facing");
    assert.ok(Math.abs((warning?.overshoot ?? 0) - 85) < 1e-9);
  });

  test("a prior mount must persist; a new mount is not required", (): void => {
    const horse = { parent: "horse", bone: "spine" as const };
    assert.deepEqual(
      compare(actor(0, AHEAD, horse), actor(0, AHEAD, null)).map((v) => v.path),
      ["$p.mount"],
    );
    assert.deepEqual(compare(actor(0, AHEAD, null), actor(0, AHEAD, horse)), []);
  });
});

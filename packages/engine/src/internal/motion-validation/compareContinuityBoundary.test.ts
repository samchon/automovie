import type {
  IAutoMovieBeatEndActorState,
  IAutoMovieBeatEndState,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieEngineViolationCollector } from "../validation-diagnostics/AutoMovieEngineViolationCollector";
import { compareContinuityBoundary } from "./compareContinuityBoundary";

function actor(node: string, x: number): IAutoMovieBeatEndActorState {
  return {
    node,
    transform: {
      translation: { x, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
      scale: { x: 1, y: 1, z: 1 },
    },
    facing: { x: 0, y: 0, z: 1 },
    pose: null,
    motion: null,
    time: 0,
    gaitPhase: null,
    rootVelocity: null,
    footPlants: null,
    mount: null,
  };
}

function state(actors: IAutoMovieBeatEndActorState[]): IAutoMovieBeatEndState {
  return { beat: "b", shot: "s", actors };
}

function compare(previous: IAutoMovieBeatEndState, opening: IAutoMovieBeatEndState) {
  const collector = new AutoMovieEngineViolationCollector();
  compareContinuityBoundary(previous, opening, "$r", { position: 0.05, facingDeg: 5 }, collector);
  return collector.items;
}

describe("compareContinuityBoundary", (): void => {
  test("matches actors by node regardless of order", (): void => {
    assert.deepEqual(
      compare(state([actor("a", 0), actor("b", 1)]), state([actor("b", 1), actor("a", 0)])),
      [],
    );
  });

  test("an actor absent from the opening is one warning and no comparison", (): void => {
    const found = compare(state([actor("a", 0)]), state([actor("b", 9)]));
    assert.deepEqual(
      found.map((v) => [v.severity, v.path, v.value]),
      [["warning", "$r.opening.actors", "a"]],
    );
  });

  test("a drifted actor is reported at its node-qualified path", (): void => {
    assert.deepEqual(
      compare(state([actor("a", 0)]), state([actor("a", 1)])).map((v) => v.path),
      ["$r.opening.actors[node=a].transform.translation"],
    );
  });

  test("an actor new in the opening is not compared", (): void => {
    assert.deepEqual(compare(state([]), state([actor("a", 0)])), []);
  });
});

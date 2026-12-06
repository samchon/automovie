import type { IAutoMovieActionCall, IAutoMovieEnginePerformShotGateContext } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { gateActors } from "./gateActors";

function check(action: { verb: string; actor: string | string[] }): [unknown, unknown][] {
  const items: [unknown, unknown][] = [];
  const context = {
    nodeIds: new Set(["ada", "bo"]),
    cameraIds: new Set(["cam"]),
    out: { push: (_: unknown, path: unknown, __: unknown, value: unknown): void => void items.push([path, value]) },
  } as unknown as IAutoMovieEnginePerformShotGateContext;
  const actors: string[] = typeof action.actor === "string" ? [action.actor] : action.actor;
  gateActors(context, action as unknown as IAutoMovieActionCall, actors, "$a");
  return items;
}

describe("gateActors", (): void => {
  test("staged nodes act, and a camera frames", (): void => {
    assert.deepEqual(check({ verb: "walk", actor: ["ada", "bo"] }), []);
    assert.deepEqual(check({ verb: "frame", actor: "cam" }), []);
  });

  test("an empty list and each repeated slot are refused", (): void => {
    assert.deepEqual(check({ verb: "walk", actor: [] }), [["$a.actor", []]]);
    assert.deepEqual(check({ verb: "walk", actor: ["ada", "ada"] }), [["$a.actor[1]", "ada"]]);
  });

  test("an unstaged actor, or a camera doing a body verb, is refused", (): void => {
    assert.deepEqual(check({ verb: "walk", actor: "ghost" }), [["$a.actor", "ghost"]]);
    assert.deepEqual(check({ verb: "walk", actor: "cam" }), [["$a.actor", "cam"]]);
  });
});

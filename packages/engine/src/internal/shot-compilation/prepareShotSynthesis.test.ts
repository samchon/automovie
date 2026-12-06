import type { IAutoMovieActionCall, IAutoMovieMotion } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareShotSynthesis } from "./prepareShotSynthesis";

function action(verb: string, actor: string | string[] | undefined): IAutoMovieActionCall {
  return { verb, actor } as unknown as IAutoMovieActionCall;
}

describe("prepareShotSynthesis", (): void => {
  test("synthesizes each (action, actor) exactly once and skips frame actions", (): void => {
    const calls: string[] = [];
    const walk: IAutoMovieActionCall = action("walk", ["a", "b"]);
    const nod: IAutoMovieActionCall = action("nod", "a");
    const frame: IAutoMovieActionCall = action("frame", "a");
    const table = prepareShotSynthesis([walk, nod, frame], (call, actor): IAutoMovieMotion | null => {
      calls.push(`${call.verb}:${actor}`);
      return null;
    });
    assert.deepEqual(calls, ["walk:a", "walk:b", "nod:a"]);
    assert.deepEqual([...table.keys()], [walk, nod]);
    assert.deepEqual([...table.get(walk)!.keys()], ["a", "b"]);
  });

  test("an action without an actor holds an empty row", (): void => {
    const free: IAutoMovieActionCall = action("look", undefined);
    assert.equal(prepareShotSynthesis([free], (): never => assert.fail("no actor")).get(free)!.size, 0);
  });
});

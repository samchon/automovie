import type { IAutoMovieBeatEndActorState, IAutoMovieBeatEndState } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { indexPreviousActorSynthesis } from "./indexPreviousActorSynthesis";

function row(node: string, time: number): IAutoMovieBeatEndActorState {
  return { node, time } as IAutoMovieBeatEndActorState;
}

describe("indexPreviousActorSynthesis", (): void => {
  test("indexes rows by node, a later duplicate winning", (): void => {
    const rows = [row("a", 1), row("b", 2), row("a", 3)];
    const index = indexPreviousActorSynthesis({ actors: rows } as unknown as IAutoMovieBeatEndState)!;
    assert.deepEqual([...index.keys()], ["a", "b"]);
    assert.equal(index.get("a"), rows[2]);
    assert.equal(index.get("b"), rows[1]);
  });

  test("no prior state has no index", (): void => {
    assert.equal(indexPreviousActorSynthesis(null), undefined);
    assert.equal(indexPreviousActorSynthesis(undefined), undefined);
  });
});

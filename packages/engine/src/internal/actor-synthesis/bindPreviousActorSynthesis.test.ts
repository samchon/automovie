import type {
  IAutoMovieActionSynthesizer,
  IAutoMovieBeatEndState,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { bindPreviousActorSynthesis } from "./bindPreviousActorSynthesis";

const previous = { actors: [] } as unknown as IAutoMovieBeatEndState;

describe("bindPreviousActorSynthesis", (): void => {
  test("a synthesizer without bindPrevious is returned unchanged", (): void => {
    const synthesize: IAutoMovieActionSynthesizer = () => null;
    assert.equal(bindPreviousActorSynthesis(synthesize, previous), synthesize);
  });

  test("bindPrevious is called once with the prior state and its result is used", (): void => {
    const bound: IAutoMovieActionSynthesizer = () => null;
    const calls: (IAutoMovieBeatEndState | null | undefined)[] = [];
    const synthesize = Object.assign((): null => null, {
      bindPrevious: (state: IAutoMovieBeatEndState | null | undefined): IAutoMovieActionSynthesizer => {
        calls.push(state);
        return bound;
      },
    });
    assert.equal(bindPreviousActorSynthesis(synthesize, previous), bound);
    assert.deepEqual(calls, [previous]);
    assert.equal(bindPreviousActorSynthesis(synthesize, null), bound);
    assert.deepEqual(calls, [previous, null]);
  });
});

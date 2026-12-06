import { AutoMovieEngineCanonicalJsonError } from "../../text/AutoMovieEngineCanonicalJsonError";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { canonicalize } from "./canonicalize";

describe("canonicalize", (): void => {
  test("encodes a value as JSON with members in code-unit order and absent members left out", (): void => {
    assert.deepEqual(canonicalize({ b: 1, a: 2 }), '{"a":2,"b":1}', "members sort by code unit");
    assert.deepEqual(canonicalize({
        skip: undefined,
        list: [1, undefined],
      }), '{"list":[1,null]}', "an undefined member is omitted and an undefined slot is null");
    assert.deepEqual(canonicalize({
        t: true,
        n: null,
        s: "x",
        o: { k: [0.5] },
      }), '{"n":null,"o":{"k":[0.5]},"s":"x","t":true}', "scalars and nesting encode as JSON");
    function refusal(value: unknown): string | null {
      try {
        canonicalize(value);
        return null;
      } catch (error) {
        return error instanceof AutoMovieEngineCanonicalJsonError
          ? `${error.code}|${error.name}|${error.category}|${error.message.startsWith(`AutoMovie canonical JSON refused ${error.category}: `)}`
          : "other";
      }
    }
    const cycle: { self?: unknown } = {};
    cycle.self = cycle;
    assert.deepEqual([refusal(new Date(0)), refusal(cycle)], [
        "automovie-canonical-json-invalid|AutoMovieCanonicalJsonError|non-plain-container|true",
        "automovie-canonical-json-invalid|AutoMovieCanonicalJsonError|cyclic-value|true",
      ], "a date is non-plain and a cycle is cyclic");
  });
});

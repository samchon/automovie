import type { IAutoMovieServiceNetwork, IAutoMovieValidation } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { refuse } from "./refuse";

const NETWORK = { id: "bathhouse-services" } as IAutoMovieServiceNetwork;

void test("passes a successful validation", (): void => {
  assert.doesNotThrow(() => refuse(NETWORK, { success: true } as IAutoMovieValidation));
});

void test("throws the first violation's path and expectation", (): void => {
  assert.throws(
    () =>
      refuse(NETWORK, {
        success: false,
        violations: [
          { path: "$input.segments[0].radius", expected: "segment radius must be > 0" },
          { path: "$input.nodes[1]", expected: "unused" },
        ],
      } as unknown as IAutoMovieValidation),
    /^Error: service network "bathhouse-services" is invalid at \$input\.segments\[0\]\.radius: segment radius must be > 0$/,
  );
});

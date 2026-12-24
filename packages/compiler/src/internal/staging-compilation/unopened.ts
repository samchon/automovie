import type { IAutoMovieStagingResult } from "@automovie/interface";

import { stagingFinding } from "./stagingFinding";

/** The answer where nobody knows the state from which a movement goes on at a second. */
export function unopened(second: number): Extract<IAutoMovieStagingResult<never>, { readonly success: false }> {
  return {
    success: false,
    value: null,
    errors: [stagingFinding({
      kind: "uncalculated",
      segments: [],
      value: second,
      expected: "The state that the bodies have reached when something is decided",
      reason: `The movement up to ${second} s could not be written, so nobody knows from where it goes on.`,
      fix: "Mend what the other findings name.",
    })],
  };
}

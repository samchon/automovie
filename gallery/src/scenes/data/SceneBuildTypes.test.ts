import { describe, expectTypeOf, test } from "vitest";

import type { SceneBuildTypes } from "./SceneBuildTypes";

describe("SceneBuildTypes.ActionParams", () => {
  /**
   * A bound name takes its template's params alone.
   *
   * A record in the deleted lexicon's shape on a bound name type-checked and
   * then failed inside the template at bake. The test build checks these
   * types, so a bound name that admits the lexicon's params again fails it.
   */
  test("types a bound name by its template's params alone", () => {
    expectTypeOf<{ kind: "sip" }>().not.toExtend<
      SceneBuildTypes.ActionParams<"handToFace">
    >();
    expectTypeOf<{ duration: number; style: "boxing" }>().toExtend<
      SceneBuildTypes.ActionParams<"strikeGuard">
    >();
  });
});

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

  /**
   * A variant that fixes some of its template's inputs leaves only those
   * optional.
   *
   * `kickRight` fixes `kickBall`'s foot. A kick that omits the authored
   * backswing, follow-through and return refuses at bake, so the test build
   * rejects it, and admits it once the three are given.
   */
  test("types a fixed variant by its template's other required params", () => {
    expectTypeOf<{ ball: string }>().not.toExtend<
      SceneBuildTypes.ActionParams<"kickRight">
    >();
    expectTypeOf<{
      ball: string;
      backswing: number;
      followThrough: number;
      recovery: number;
    }>().toExtend<SceneBuildTypes.ActionParams<"kickRight">>();
  });
});

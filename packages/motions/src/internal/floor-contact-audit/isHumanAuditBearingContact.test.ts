import type { IAutoMovieMotionHumanContactWindow } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { isHumanAuditBearingContact } from "./isHumanAuditBearingContact";

describe("isHumanAuditBearingContact", (): void => {
  test("bears body weight on planted, pivoting, seated, lying and bearing windows only", (): void => {
    const cases: [IAutoMovieMotionHumanContactWindow["kind"], boolean][] = [
      ["plant", true],
      ["pivot", true],
      ["seat", true],
      ["lie", true],
      ["bear", true],
      ["grip", false],
      ["strike", false],
    ];
    for (const [kind, bears] of cases)
      assert.equal(isHumanAuditBearingContact(kind), bears, kind);
  });
});

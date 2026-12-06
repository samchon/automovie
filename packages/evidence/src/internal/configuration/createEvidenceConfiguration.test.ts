import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { createEvidenceConfiguration } from "./createEvidenceConfiguration";

describe("createEvidenceConfiguration", (): void => {
  test("refuses a relative production directory", (): void => {
    for (const location of ["films/scene", "./scene", ""])
      assert.throws(
        () => createEvidenceConfiguration({ location }),
        /Evidence location must be an absolute project directory/u,
        location,
      );
  });
});

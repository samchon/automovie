import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { twist } from "./twist";

describe("twist", () => {
  test("throws when the table gives the joint no twist", () => {
    assert.throws(() => twist("spine", null), /gives the spine no twist/);
    assert.throws(() => twist("chest", undefined), /gives the chest no twist/);
  });
});

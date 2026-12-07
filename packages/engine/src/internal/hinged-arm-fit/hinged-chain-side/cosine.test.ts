
import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { cosine } from "./cosine";

describe("cosine", () => {
  test("reads the cosine of degrees", () => {
    assert.equal(cosine(0), 1);
    assert.ok(nclose(cosine(60), 0.5, 1e-15));
    assert.ok(nclose(cosine(-180), -1, 1e-15));
  });
});

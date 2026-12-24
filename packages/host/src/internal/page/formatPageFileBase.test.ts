import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { formatPageFileBase } from "./formatPageFileBase";

describe("formatPageFileBase", (): void => {
  test("names a folder of either platform, with what an address cannot hold escaped", (): void => {
    assert.equal(formatPageFileBase("/home/me/film"), "/@fs/home/me/film/");
    assert.equal(formatPageFileBase("D:\\my film\\take #2\\"), "/@fs/D:/my%20film/take%20%232/");
  });
});

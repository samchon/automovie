import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { furnishRoomRole } from "./furnishRoomRole";

describe("furnishRoomRole", (): void => {
  test("names the group itself by prefix and ordinal for an empty member suffix", (): void => {
    assert.equal(furnishRoomRole("table", 3, ""), "table-3");
  });

  test("appends a named member under its group's role", (): void => {
    assert.equal(furnishRoomRole("table", 3, "chair-near"), "table-3/chair-near");
  });
});

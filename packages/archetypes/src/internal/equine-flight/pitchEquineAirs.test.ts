import { assert, describe, test } from "../../../../../test/src/support/unit";
import { pitchEquineAirs } from "./pitchEquineAirs";

describe("pitchEquineAirs", (): void => {
  test("rears the pesade to 45 degrees with the ground", (): void => {
    assert.equal(pitchEquineAirs("pesade"), 45);
  });

  test("rears the levade to the middle of its 30 to 35 degrees", (): void => {
    assert.equal(pitchEquineAirs("levade"), 32.5);
  });
});

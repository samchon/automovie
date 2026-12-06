import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { fileExtension } from "./fileExtension";

describe("fileExtension", (): void => {
  test("lowercases the last suffix of the final path component", (): void => {
    assert.equal(fileExtension("assets.v2/actor.high.GLB"), ".glb");
    assert.equal(fileExtension("actor.Vrm"), ".vrm");
    assert.equal(fileExtension("actor."), ".");
  });

  test("ignores a dot in a folder and reads a name without one as no extension", (): void => {
    assert.equal(fileExtension("assets.v2/actor"), "");
    assert.equal(fileExtension(""), "");
  });
});

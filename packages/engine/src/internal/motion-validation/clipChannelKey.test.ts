import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { clipChannelKey } from "./clipChannelKey";

describe("clipChannelKey", (): void => {
  test("a node target keys by node and path", (): void => {
    assert.equal(
      clipChannelKey({ kind: "node", node: "hips", path: "rotation" }),
      "node:hips:rotation",
    );
  });

  test("a pointer target keys by its pointer alone", (): void => {
    assert.equal(
      clipChannelKey({ kind: "pointer", pointer: "/lights/key/intensity", valueType: "scalar" }),
      "ptr:/lights/key/intensity",
    );
  });

  test("a pointer spelling a node path does not alias the node", (): void => {
    assert.notEqual(
      clipChannelKey({ kind: "pointer", pointer: "/nodes/hips/rotation", valueType: "quaternion" }),
      clipChannelKey({ kind: "node", node: "hips", path: "rotation" }),
    );
  });

  test("property order does not change the key", (): void => {
    assert.equal(
      clipChannelKey({ path: "scale", node: "n", kind: "node" }),
      clipChannelKey({ kind: "node", node: "n", path: "scale" }),
    );
  });
});

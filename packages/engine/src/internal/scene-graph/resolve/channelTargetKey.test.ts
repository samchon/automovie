import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { channelTargetKey } from "./channelTargetKey";

describe("channelTargetKey", (): void => {
  test("keys node targets by node and path and pointer targets by pointer, under disjoint prefixes", (): void => {
    assert.equal(channelTargetKey({ kind: "node", node: "arm", path: "rotation" }), "node:arm:rotation");
    assert.equal(channelTargetKey({ kind: "pointer", pointer: "/materials/0/alpha", valueType: "scalar" }), "ptr:/materials/0/alpha");
    // A pointer whose text reads like a node key still keys apart from that node.
    assert.notEqual(
      channelTargetKey({ kind: "pointer", pointer: "node:arm:rotation", valueType: "quaternion" }),
      channelTargetKey({ kind: "node", node: "arm", path: "rotation" }),
    );
  });

  test("keys without admission, so a malformed channel still yields its key", (): void => {
    assert.equal(channelTargetKey({ kind: "node", node: "", path: "scale" }), "node::scale");
  });
});

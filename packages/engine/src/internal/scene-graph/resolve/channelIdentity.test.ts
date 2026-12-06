import type { IAutoMovieChannel } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { channelIsRotation } from "./channelIsRotation";
import { channelKey } from "./channelKey";

describe("channel identity", () => {
  test("keys node and pointer channels apart and marks quaternion channels as rotations", () => {
    const cases: readonly [IAutoMovieChannel, string, boolean][] = [
      [{ kind: "node", node: "arm", path: "rotation" }, "node:arm:rotation", true],
      [{ kind: "node", node: "arm", path: "translation" }, "node:arm:translation", false],
      [{ kind: "node", node: "face", path: "weights" }, "node:face:weights", false],
      [{ kind: "pointer", pointer: "/nodes/0/rotation", valueType: "quaternion" }, "ptr:/nodes/0/rotation", true],
      [{ kind: "pointer", pointer: "/lights/lamp/intensity", valueType: "scalar" }, "ptr:/lights/lamp/intensity", false],
    ];
    for (const [channel, key, rotation] of cases) {
      assert.equal(channelKey(channel), key);
      assert.equal(channelIsRotation(channel), rotation);
    }
  });

  test("refuses an unknown node path or pointer value type", () => {
    for (const [channel, message] of [
      [{ kind: "node", node: "arm", path: "skew" }, /unknown channel path "skew"/],
      [{ kind: "pointer", pointer: "/p", valueType: "mat4" }, /unknown channel valueType "mat4"/],
    ] as unknown as [IAutoMovieChannel, RegExp][]) {
      assert.throws(() => channelKey(channel), message);
      assert.throws(() => channelIsRotation(channel), message);
    }
  });
});

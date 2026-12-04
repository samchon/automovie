import type {
  IAutoMovieChannel,
  IAutoMovieDrivenCurve,
  IAutoMovieDrivenDriver,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../test/src/support/unit";
import { AutoMovieEngineResolve as Resolve } from "../index";

describe("AutoMovieEngineResolve", () => {
  test("identifies node and pointer channels and recognizes quaternion rotation", () => {
    const cases: readonly [IAutoMovieChannel, string, boolean][] = [
      [{ kind: "node", node: "arm", path: "rotation" }, "node:arm:rotation", true],
      [{ kind: "node", node: "arm", path: "translation" }, "node:arm:translation", false],
      [
        { kind: "pointer", pointer: "/nodes/0/rotation", valueType: "quaternion" },
        "ptr:/nodes/0/rotation",
        true,
      ],
      [
        { kind: "pointer", pointer: "/cameras/0/fovY", valueType: "scalar" },
        "ptr:/cameras/0/fovY",
        false,
      ],
    ];
    for (const [channel, key, rotation] of cases) {
      assert.equal(Resolve.channelKey(channel), key);
      assert.equal(Resolve.channelIsRotation(channel), rotation);
    }
  });

  test("reads driven keys exactly, linearly interpolates and holds the ends", () => {
    const curve: IAutoMovieDrivenCurve = {
      points: [
        { source: 0, output: 0 },
        { source: 1, output: 10 },
        { source: 3, output: 4 },
      ],
    };
    for (const [source, expected] of [
      [2, 7], [undefined, 0], [0.5, 5], [1, 10], [9, 4], [-5, 0],
    ] as const)
      assert.equal(Resolve.evaluateDrivenCurve(source, curve), expected);
  });

  test("orders channel producers before dependents and keeps independent input order", () => {
    const producer = driven("b", "a");
    const dependent = driven("c", "b");
    const independent = driven("y", "z");
    const ordered = Resolve.orderValueDrivers([independent, dependent, producer]);
    assert.equal(ordered.length, 3);
    assert.strictEqual(ordered[0], independent);
    assert.strictEqual(ordered[1], producer);
    assert.strictEqual(ordered[2], dependent);
  });

  test("refuses cyclic channel dependencies", () => {
    assert.throws(
      () => Resolve.orderValueDrivers([driven("a", "b"), driven("b", "a")]),
      /driver dependency cycle/,
    );
  });
});

function driven(output: string, source: string): IAutoMovieDrivenDriver {
  return {
    type: "driven",
    output: { kind: "node", node: output, path: "translation" },
    source: { kind: "node", node: source, path: "translation" },
  };
}

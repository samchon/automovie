import type { IAutoMovieDrivenDriver } from "@automovie/interface";

import { assert, describe, test } from "../../../../tooling/test-runner/src/support/unit";
import { AutoMovieEngineResolve as Resolve } from "../index";

describe("AutoMovieEngineResolve", () => {
  test("delegates channel, curve, ordering and naming operations to their owners", () => {
    const producer: IAutoMovieDrivenDriver = driven("/b", "/a");
    const reader: IAutoMovieDrivenDriver = driven("/c", "/b");
    assert.equal(Resolve.channelKey({ kind: "node", node: "arm", path: "rotation" }), "node:arm:rotation");
    assert.equal(Resolve.channelIsRotation({ kind: "pointer", pointer: "/p", valueType: "quaternion" }), true);
    assert.equal(Resolve.evaluateDrivenCurve(2, { points: [{ source: 0, output: 0 }, { source: 4, output: 8 }] }), 4);
    assert.equal(Resolve.prepareEvaluateDrivenCurve({ points: [{ source: 0, output: 1 }] })(undefined), 1);
    assert.deepEqual(Resolve.orderValueDrivers([reader, producer]), [producer, reader]);
    assert.equal(Resolve.placementNodePrefix("set-14"), "set-14/");
    // An omitted role or owner reaches the owner as its default.
    assert.throws(() => Resolve.readLocal(new Map(), "x"), /^Error: world driver descendant local transform node "x"/);
    assert.throws(() => Resolve.readWorld(new Map(), "x", "aim owner"), /^Error: world driver aim owner node "x"/);
  });
});

function driven(output: string, source: string): IAutoMovieDrivenDriver {
  return {
    type: "driven",
    output: { kind: "pointer", pointer: output, valueType: "scalar" },
    source: { kind: "pointer", pointer: source, valueType: "scalar" },
  };
}

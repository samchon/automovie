import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieEngineSpace } from "../../space/AutoMovieEngineSpace";
import { prepareUndersideGap } from "./prepareUndersideGap";

describe("prepareUndersideGap", (): void => {
  const soffit = {
    polygon: {
      outer: AutoMovieEngineSpace.footprintRing([
        { x: 0, y: 2.5, z: 0 },
        { x: 4, y: 2.5, z: 0 },
        { x: 4, y: 2.5, z: 4 },
        { x: 0, y: 2.5, z: 4 },
      ]),
      holes: [],
    },
    height: { height: { kind: "constant" as const, value: 2.5 } },
  };
  const readGap = prepareUndersideGap(soffit);

  test("measures the clearance from a piece's top to the soffit above and returns null outside its footprint", (): void => {
    // Lamp box top at max.y = 2.45 m under soffit at 2.5 m -> gap = +0.05 m.
    const under = readGap({
      min: { x: 1, y: 2.1, z: 1 },
      max: { x: 2, y: 2.45, z: 2 },
    });
    assert.ok(under !== null && Math.abs(under - 0.05) <= 1e-12);

    // Box outside [0, 4] x [0, 4] has no contact probes under the soffit -> null.
    assert.equal(
      readGap({
        min: { x: 6, y: 2.1, z: 6 },
        max: { x: 7, y: 2.45, z: 7 },
      }),
      null,
    );
  });
});

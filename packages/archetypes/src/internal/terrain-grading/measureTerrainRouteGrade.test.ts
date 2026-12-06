import { AutoMovieEngineSpace } from "@automovie/engine";
import type { IAutoMovieHeightRule } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { measureTerrainRouteGrade } from "./measureTerrainRouteGrade";

describe("terrain route grade", (): void => {
  test("finds the steep side of a diagonal corner crossing in either direction", (): void => {
    const origin: number = 2 ** 20;
    const rule: IAutoMovieHeightRule = {
      kind: "heightfield",
      originX: origin,
      originZ: -origin,
      spacingX: 1,
      spacingZ: 1,
      rows: 3,
      columns: 3,
      samples: [0, 0, 0, 0, 1, 1, 0, 1, 1],
    };
    const height = AutoMovieEngineSpace.prepareSurfaceHeightAt({ height: rule });
    const segment: Parameters<typeof measureTerrainRouteGrade>[0] = {
      from: { x: origin + 0.25, y: 1 / 16, z: -origin + 0.25 },
      to: { x: origin + 1.75, y: 1, z: -origin + 1.75 },
      length: 1.5 * Math.SQRT2,
      fromLanding: 0,
      toLanding: 0,
    };
    // The first square has height x*z in its local chart, hence the diagonal
    // tangent approaches sqrt(2) at (1, 1). The next square is flat.
    assert(
      Math.abs(measureTerrainRouteGrade(segment, rule, height) - Math.SQRT2) <
        1e-12,
    );
    assert(
      Math.abs(
        measureTerrainRouteGrade(
          { ...segment, from: segment.to, to: segment.from },
          rule,
          height,
        ) - Math.SQRT2,
      ) < 1e-12,
    );
  });

  test("reads the magnitude of a descending plane with no interior lattice", (): void => {
    const rule: IAutoMovieHeightRule = {
      kind: "plane",
      originHeight: 2,
      slopeX: -0.75,
      slopeZ: 2,
    };
    const height = AutoMovieEngineSpace.prepareSurfaceHeightAt({ height: rule });
    const segment: Parameters<typeof measureTerrainRouteGrade>[0] = {
      from: { x: 0, y: 2, z: 0 },
      to: { x: 4, y: -1, z: 0 },
      length: 4,
      fromLanding: 0,
      toLanding: 0,
    };
    assert.equal(measureTerrainRouteGrade(segment, rule, height), 0.75);
  });
});

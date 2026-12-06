import type {
  IAutoMovieLight,
  IAutoMovieStageLight,
  IAutoMovieStageLightLegacyDirectional,
} from "@automovie/interface";

import { qclose } from "../../../../tooling/test-runner/src/support/numeric/qclose";
import { assert, test } from "../../../../tooling/test-runner/src/support/unit";
import { AutoMovieEngineStaging } from "./AutoMovieEngineStaging";

test("light placement chooses a world transform", (): void => {
  /**
   * The shortest quarter turn uses one trigonometric pair and unit-scale
   * products.
   */
  const AIM_ROUNDING: number = 16 * Number.EPSILON;

  const spot: IAutoMovieStageLight = {
    node: "spot",
    type: "spot",
    position: { x: 1, y: 2, z: 3 },
    direction: { x: 1, y: 0, z: 0 },
    intensity: 1,
    castShadow: true,
    shadow: { mapSize: 256, bias: 0, normalBias: 0, near: 0.25, far: 8 },
  };
  const lowered: IAutoMovieLight = AutoMovieEngineStaging.lowerLightPlacement(
    spot,
  );
  assert.equal(
    lowered.type === "spot" &&
      lowered.range === 0 &&
      lowered.coneAngle === 45 &&
      lowered.castShadow === true &&
      lowered.shadow === spot.shadow &&
      qclose(
        lowered.transform.rotation,
        { x: 0, y: -Math.SQRT1_2, z: 0, w: Math.SQRT1_2 },
        AIM_ROUNDING,
      ),
    true,
    "the spot aims −Z at +X and takes the default optical bounds",
  );
  const point: IAutoMovieLight = AutoMovieEngineStaging.lowerLightPlacement({
    node: "point",
    type: "point",
    position: { x: 0, y: 1, z: 2 },
    range: 4,
    intensity: 1,
  });
  const legacy: IAutoMovieStageLightLegacyDirectional = {
    node: "sun",
    intensity: 100,
    direction: { x: 0, y: 0, z: -1 },
  };
  assert.deepEqual(
    AutoMovieEngineStaging.lowerLightPlacement(legacy),
    AutoMovieEngineStaging.lowerLightPlacement({
      ...legacy,
      type: "directional",
    }),
    "legacy and tagged directional placements lower identically",
  );
  assert.equal(
    point.type === "point" && point.range === 4,
    true,
    "the point has no aim and keeps its range",
  );
  assert.deepEqual(
    [point.transform, point.color],
    [
      {
        translation: { x: 0, y: 1, z: 2 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
        scale: { x: 1, y: 1, z: 1 },
      },
      { r: 1, g: 1, b: 1, a: null, hex: null },
    ],
    "the point's world frame and neutral color",
  );
});

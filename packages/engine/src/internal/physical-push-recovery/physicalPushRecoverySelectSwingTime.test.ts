import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieEnginePhysicalPlanarPolygon } from "../../physics/AutoMovieEnginePhysicalPlanarPolygon";
import { physicalPushRecoverySelectSwingTime } from "./physicalPushRecoverySelectSwingTime";

describe("physicalPushRecoverySelectSwingTime", () => {
  const region = (remaining: number): AutoMovieEnginePhysicalPlanarPolygon.IPoint[] => [{ x: remaining, y: 0 }];

  test("takes the first candidate time whose capture region is accepted", () => {
    const asked: number[] = [];
    const chosen = physicalPushRecoverySelectSwingTime([0.2, 0.3, 0.4, 0.5], region, (polygon) => {
      asked.push(polygon[0]!.x);
      return polygon[0]!.x >= 0.3;
    });
    assert.deepEqual(chosen, { time: 0.3, region: [{ x: 0.3, y: 0 }] });
    assert.deepEqual(asked, [0.2, 0.3]);
  });

  test("falls back to the last time, unchecked, when no earlier region fits", () => {
    const asked: number[] = [];
    const chosen = physicalPushRecoverySelectSwingTime([0.2, 0.3, 0.4], region, (polygon) => {
      asked.push(polygon[0]!.x);
      return false;
    });
    assert.deepEqual(chosen, { time: 0.4, region: undefined });
    assert.deepEqual(asked, [0.2, 0.3]);
  });
});

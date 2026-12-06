import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeRefusal } from "../../core/AutoMovieArchetypeRefusal";
import type { IQuadrupedEquipmentBearingStation } from "./IQuadrupedEquipmentBearingStation";
import { prepareQuadrupedEquipmentPlan } from "./prepareQuadrupedEquipmentPlan";
import { stationQuadrupedEquipmentBearing } from "./stationQuadrupedEquipmentBearing";

/** An oval 0.3 m across and 0.25 m deep about the axis. */
const SECTION = { halfWidth: 0.3, halfDepth: 0.25 };

function near(actual: IAutoMovieVector3, expected: IAutoMovieVector3, label: string): void {
  for (const axis of ["x", "y", "z"] as const)
    assert.ok(Math.abs(actual[axis] - expected[axis]) <= 1e-12, `${label} ${axis}: ${actual[axis]}`);
}

describe("stationQuadrupedEquipmentBearing", (): void => {
  test("seats a level frame rail on the flank's widest vertex on its own side", (): void => {
    for (const sign of [1, -1]) {
      const station: IQuadrupedEquipmentBearingStation = stationQuadrupedEquipmentBearing(
        prepareQuadrupedEquipmentPlan("ox"),
        SECTION,
        { x: sign * 0.5, y: 0, z: 0 },
        0.02,
      );
      near(station.point, { x: sign * 0.3, y: 0, z: 0 }, "point");
      near(station.normal, { x: sign, y: 0, z: 0 }, "normal");
    }
  });

  test("keeps the chosen vertex's tangent plane at least the separation below a raised rail", (): void => {
    const frame: IAutoMovieVector3 = { x: 0.35, y: 0.45, z: 0 };
    const { point, normal }: IQuadrupedEquipmentBearingStation = stationQuadrupedEquipmentBearing(
      prepareQuadrupedEquipmentPlan("ox"),
      SECTION,
      frame,
      0.02,
    );
    // The vertex lies on the oval, and the normal is the oval's there.
    assert.ok(Math.abs((point.x / 0.3) ** 2 + (point.y / 0.25) ** 2 - 1) <= 1e-12);
    assert.ok(point.y > 0, String(point.y));
    const scale: number = Math.hypot(point.x / 0.09, point.y / 0.0625);
    near(normal, { x: point.x / 0.09 / scale, y: point.y / 0.0625 / scale, z: 0 }, "normal");
    assert.ok(normal.x * (frame.x - point.x) + normal.y * (frame.y - point.y) >= 0.02);
  });

  test("refuses a frame rail too close to the flank for any vertex", (): void => {
    assert.throws(
      (): IQuadrupedEquipmentBearingStation =>
        stationQuadrupedEquipmentBearing(prepareQuadrupedEquipmentPlan("ox"), SECTION, { x: 0.31, y: 0, z: 0 }, 0.02),
      (error: unknown): boolean => error instanceof AutoMovieArchetypeRefusal && error.archetype === "ox" && error.axis.endsWith("pack.bearing"),
    );
  });
});

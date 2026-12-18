import assert from "node:assert/strict";
import { AutoMovieCoreEnvironmentCompiler } from "@automovie/core";
import { describe, test } from "vitest";

import { requireArchetypeFixture } from "../seeded-parameters/requireArchetypeFixture";
import { coasterCarEnvironmentRideArchetype } from "../ride-vehicles/coasterCarEnvironmentRideArchetype";
import { declareEnvironmentRide } from "./declareEnvironmentRide";

describe("declareEnvironmentRide", (): void => {
  test("compiles the coaster car on a track with its stops, rails and platforms", (): void => {
    const result = AutoMovieCoreEnvironmentCompiler.compile({
      id: "park",
      entries: [
        {
          id: "ride",
          content: requireArchetypeFixture(
            declareEnvironmentRide({
              path: {
                points: [
                  { x: 0, y: 0, z: 0 },
                  { x: 0, y: 0, z: 30 },
                ],
                join: "straight",
              },
              car: coasterCarEnvironmentRideArchetype(undefined),
              boarding: "boarding",
              rest: 5,
              stops: { entry: 5, exit: 25 },
            }),
          ),
        },
      ],
    });
    const anchors: string[] = Object.keys(
      requireArchetypeFixture(result).anchors,
    );
    for (const id of ["stops/entry", "stops/exit", "carrier", "carrier/seat"])
      assert.ok(anchors.includes(`ride/${id}`), anchors.join(", "));
  });
});

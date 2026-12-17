import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeExtent } from "../test/archetypes/archetypeExtent";
import { requireArchetypeFixture } from "../seeded-parameters/requireArchetypeFixture";
import { createCarArchetype } from "./createCarArchetype";

function close(actual: number, expected: number, label: string): void {
  assert.ok(Math.abs(actual - expected) <= 1e-9, `${label}: ${actual} is not ${expected}`);
}

describe("createCarArchetype", (): void => {
  test("stands a sedan's driver seat on its own cushion's front top edge at both Class A heights", (): void => {
    for (const [model, height] of [
      ["corolla", 0.127],
      ["camry", 0.405],
    ] as const) {
      const car = requireArchetypeFixture(createCarArchetype({ kind: "sedan", model, seatHeight: height }));
      const seat = car.affordance("driverSeat");
      const cushion = (axis: "x" | "y" | "z") => archetypeExtent(car, axis, ["cushion-driver"]);
      close(seat.frame.translation.y, cushion("y").high, `${model} top`);
      close(seat.frame.translation.z, cushion("z").high, `${model} front`);
      close(seat.width!, cushion("x").size, `${model} width`);
      close(seat.depth!, cushion("z").size, `${model} depth`);
    }
  });

  test("keeps each commercial seating package accessible and clear of its partition through full recline", (): void => {
    for (const spec of [
      { kind: "van", model: "transitL1" },
      { kind: "van", model: "transitL2" },
      { kind: "pickup", model: "ranger4x2" },
      { kind: "pickup", model: "ranger4x4" },
    ] as const)
      for (const drive of ["left", "right"] as const) {
        const car = requireArchetypeFixture(createCarArchetype({ ...spec, drive, recline: 30 }));
        const van: boolean = spec.kind === "van";
        const wall = archetypeExtent(car, "z", [van ? "bulkhead" : "cab-back"]);
        const load = car.affordance(van ? "cargo" : "bed");
        close(load.frame.translation.z + load.depth! / 2, wall.low, "load face");
        for (const [name, aperture] of [
          ["driver", "driverAperture"],
          ["passenger", "passengerAperture"],
          ["rear", "rearLeftAperture"],
          ["rear", "rearRightAperture"],
        ] as const) {
          if (name === "rear" && van) continue;
          const entry = car.affordance(aperture);
          const cushion = archetypeExtent(car, "z", [`cushion-${name}`]);
          assert.ok(cushion.low > entry.frame.translation.z - entry.width! / 2, aperture);
          assert.ok(cushion.high < entry.frame.translation.z + entry.width! / 2, aperture);
        }
        for (const angle of [0, 15, 30]) {
          const posed = requireArchetypeFixture(
            car.articulate({
              driverSeatBack: angle,
              passengerSeatBack: angle,
              ...(van ? {} : { rearSeatBack: angle }),
            }),
          ).shapes();
          for (const id of van ? ["driver", "passenger"] : ["rear"])
            assert.ok(
              archetypeExtent(posed, "z", [`backrest-${id}`]).low > wall.high,
              `${spec.model} ${drive} ${id} at ${angle}`,
            );
        }
      }
  });
});

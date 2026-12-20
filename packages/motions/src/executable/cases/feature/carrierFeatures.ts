import { AutoMovieArchetypeCar } from "@automovie/archetypes";
import type { IAutoMovieMotionHumanProp } from "@automovie/interface";

import { requireArchetypeFixture } from "../../../internal/test/requireArchetypeFixture";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanCar } from "../../../templates/carrier/AutoMovieMotionHumanCar";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";

/**
 * A person gets into a car through its open door: the leg nearer the car goes
 * in first, the pelvis lands on the seat and the other leg follows, and they end
 * seated.
 */
export function carrierFeatures(): readonly IMotionFeatureCase[] {
  return [
    {
      name: "carrier-car-get-in",
      location: { file: "packages/motions/src/executable/cases/feature/carrierFeatures.ts", line: 19, column: 7 },
      performers: [
        { subject: "a", body: "m-average", at: BESIDE_DOOR, yaw: 90 },
      ],
      props: [car()],
      composition: AutoMovieMotionHumanChain.subject("a").play({
        id: "getIn",
        location: { file: "packages/motions/src/executable/cases/feature/carrierFeatures.ts", line: 26, column: 9 },
        ...AutoMovieMotionHumanCar.getIn({
          seat: AutoMovieMotionHumanObject.prepareSeat(
            sedan(),
            "driverSeat",
            "car",
          ),
          through: AutoMovieMotionHumanObject.aperture("car", "driverAperture"),
        }),
      }),
      promises: [
        { type: "order", instants: ["leadIn", "seated", "swung"] },
        { type: "end", base: "seated" },
      ],
    },
  ];
}

/** The stock sedan, standing at the origin facing +Z. */
function car(): IAutoMovieMotionHumanProp {
  return AutoMovieMotionHumanObject.prop("car", sedan(), {
    at: { x: 0, y: 0, z: 0 },
    yaw: 0,
  });
}

/**
 * The stock sedan the action is given, built when a case is listed so that a
 * broken archetype fails its own case and not every feature case.
 */
function sedan() {
  return requireArchetypeFixture(AutoMovieArchetypeCar.create({ kind: "sedan" }));
}

/** The floor point beside the driver's door, facing the car. */
const BESIDE_DOOR = { x: 0.75, y: 0, z: -0.2 };

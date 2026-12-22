import { AutoMovieArchetypeCar } from "@automovie/archetypes";
import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type { IAutoMovieMotionPerformance } from "@automovie/interface";

import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanObject } from "../../../primitives/human/perform/AutoMovieMotionHumanObject";
import { AutoMovieMotionHumanCar } from "../../../templates/carrier/AutoMovieMotionHumanCar";
import type { IMotionFeatureCase } from "./IMotionFeatureCase";

interface ICarrierStage {
  entry?: Omit<Parameters<typeof AutoMovieMotionHumanCar.getIn>[0], "seat" | "through">;
}

/**
 * A person gets into a car through its open door: the leg nearer the car goes
 * in first, the pelvis lands on the seat and the other leg follows, and they end
 * seated.
 */
export function carrierFeatures(stage: ICarrierStage = {}): readonly IMotionFeatureCase[] {
  const entry = stage.entry ?? DEFAULT_ENTRY;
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
          ...entry,
          seat: AutoMovieMotionHumanObject.prepareSeat("car", "driverSeat"),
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
function car(): IAutoMovieMotionPerformance.IProp {
  return AutoMovieMotionHumanObject.prop({
    id: "car",
    location: { file: "packages/motions/src/executable/cases/feature/carrierFeatures.ts", line: 44, column: 5 },
    subject: sedan(),
    frame: { position: { x: 0, y: 0, z: 0 }, rotation: AutoMovieGeometryQuaternion.identity() },
    fixed: true,
  });
}

/**
 * The stock sedan the action is given, built when a case is listed so that a
 * broken archetype fails its own case and not every feature case.
 */
function sedan() {
  return AutoMovieArchetypeCar.create(
    {
      location: { file: "packages/motions/src/executable/cases/feature/carrierFeatures.ts", line: 55, column: 41 },
      kind: "sedan",
      drive: "left",
      steeringDiameter: 0.37,
      steeringAngle: 22,
      pedalTravel: 0.05,
      bonnetSwing: 52,
      recline: 28,
      bumpTravel: 0.075,
      droopTravel: 0.08,
      seatHeight: 0.28,
      hipAboveSeat: 0.0975,
      pedalPlane: 60,
      seatAft: 0.85,
      frontOverhang: 0.9,
      steeringRatio: 16,
      lockTurns: 2.4,
      bootSwing: 90,
      wheelDiameter: 0.632,
      measurements: {
        corolla: { height: 1.445, mass: 1360 },
        camry: { length: 4.9, mass: 1580 },
      },
    },
    1,
  );
}

/** The floor point beside the driver's door, facing the car. */
const BESIDE_DOOR = { x: 0.75, y: 0, z: -0.2 };

const DEFAULT_ENTRY: NonNullable<ICarrierStage["entry"]> = {
  gap: 0.02,
  approach: { type: "site", entity: "car", site: "driverSeat" },
  settling: 0.25,
  transfer: 1.8,
  swing: 1,
  hold: 0.5,
};

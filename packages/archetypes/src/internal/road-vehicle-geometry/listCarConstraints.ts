import type { IAutoMovieModelConstraint } from "@automovie/interface";

import type { AutoMovieArchetypeCar } from "../../models/vehicles/land/AutoMovieArchetypeCar";
import type { CarDimension } from "./CarDimension";
import type { ICarBuild } from "./ICarBuild";

type Row = IAutoMovieModelConstraint<CarDimension>;

/** Half a wheel and its clearance: the reach of an arch from its axle. */
const ARCH = { wheelDiameter: -0.5, wheelClearance: -1 } as const;

/** The top of an arch above the ground, over a wheel at full bump. */
const CROWN = {
  wheelDiameter: -1,
  bumpTravel: -1,
  wheelClearance: -1,
} as const;

/**
 * The rows that keep each wheel arch between the parts beside it. A front wheel
 * at full lock against its wheelhouse needs a clearance over joint travels,
 * which a declaration cannot ask for, so the cases read it.
 */
export function listCarConstraints(
  kind: AutoMovieArchetypeCar.Kind,
  build: ICarBuild,
  engine: boolean,
): readonly Row[] {
  const wheelhouse = (
    id: "frontWheelhouse" | "rearWheelhouse",
    end: string,
  ): Row => ({
    terms: { [id]: 1, wheelInset: -1, tyreWidth: -1 },
    minimum: build.hub.cap + build.sheet.liner,
    reason: `The ${end} wheelhouse is deeper than its tyre is wide.`,
  });
  return [
    {
      terms: { frontOverhang: 1, ...ARCH },
      minimum: build.sheet.bumper,
      reason: "The front wheel arch ends behind the bumper.",
    },
    {
      terms: { length: 1, wheelbase: -1, frontOverhang: -1, ...ARCH },
      minimum: build.sheet.rear + build.sheet.liner,
      reason: "The rear wheel arch ends ahead of the rear panel.",
    },
    {
      terms: { doorAxle: 1, ...ARCH },
      minimum: build.sheet.liner,
      reason: "The front door hangs behind the front wheel arch.",
    },
    {
      terms:
        kind === "pickup"
          ? { bedFloor: 1, bedDepth: 1, bonnetDrop: -1, bumperTop: -1 }
          : { beltHeight: 1, bonnetDrop: -1, bumperTop: -1 },
      minimum: build.sheet.liner,
      reason: "The bonnet's leading edge lies over the bumper.",
    },
    {
      terms:
        kind === "pickup"
          ? { bedFloor: 1, bedDepth: 1, floorHeight: -1, windowHeight: -1 }
          : kind === "van"
            ? { beltHeight: 1, sideStep: -1, windowHeight: -1 }
            : { beltHeight: 1, floorHeight: -1, windowHeight: -1 },
      minimum: 0,
      reason: "A side window goes down into its door.",
    },
    wheelhouse("frontWheelhouse", "front"),
    wheelhouse("rearWheelhouse", "rear"),
    kind === "pickup"
      ? {
          terms: { bedFloor: 1, bedDepth: 1, ...CROWN },
          minimum: build.sheet.liner,
          reason: "The bed's rail lies over the wheel arch.",
        }
      : {
          terms: { beltHeight: 1, ...CROWN },
          minimum: build.sheet.liner,
          reason: "The belt line lies over the wheel arch.",
        },
    ...(kind === "sedan" || kind === "hatchback"
      ? [
          {
            terms: { rearDoorAxle: -1, wheelDiameter: 0.5, wheelClearance: 1 },
            minimum: 0,
            reason: "The rear door ends over the rear wheel arch.",
          },
          {
            // From the firewall back to the hinge.
            terms: { footwell: 1, pillarSeat: 1, frontDoor: -1 },
            minimum: 0,
            reason: "The front door hangs behind the firewall.",
          },
          {
            // From the bumper back to the firewall.
            terms: {
              frontOverhang: 1,
              doorAxle: 1,
              frontDoor: 1,
              pillarSeat: -1,
              footwell: -1,
            },
            minimum: build.sheet.bumper + build.sheet.liner,
            reason: "The firewall lies behind the bumper.",
          },
          ...(engine
            ? [
                {
                  terms: {
                    frontOverhang: 1,
                    doorAxle: 1,
                    frontDoor: 1,
                    pillarSeat: -1,
                    footwell: -1,
                  },
                  minimum: build.sheet.bumper + build.sheet.liner + 2 * build.engine.gap,
                  reason: "The engine has its room between the bumper and the firewall.",
                },
              ]
            : []),
        ]
      : []),
    ...(kind === "pickup"
      ? [
          {
            terms: { bedWidth: 0.5, width: -0.5, rearWheelhouse: 1 },
            minimum: build.sheet.liner,
            reason: "The wheelhouses stand inside the bed.",
          },
        ]
      : []),
    ...(kind === "van"
      ? [
          {
            // The opening's rear edge less the lined arch's front edge.
            terms: {
              wheelbase: 1,
              frontOverhang: 1,
              length: -1,
              loadLength: 1,
              sideDoorWidth: -1,
              ...ARCH,
            },
            minimum: build.sheet.liner - build.sheet.rear,
            reason: "The sliding door's opening ends ahead of the rear wheelhouse.",
          },
        ]
      : []),
  ];
}

import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { IAutoMovieModelConstraint } from "@automovie/interface";

import type { CarDimension } from "./CarDimension";
import type { ICarBuild } from "./ICarBuild";
import type { ICarTraits } from "./ICarTraits";
import { reachCarRear } from "./reachCarRear";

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
  { rows, rear, parted, sliding }: ICarTraits,
  build: ICarBuild,
  engine: boolean,
): readonly Row[] {
  /** The windows' lower edge above the ground, which a bed's rail is for its cab. */
  const belt: Row["terms"] =
    rear === "bed" ? { bedFloor: 1, bedDepth: 1 } : { beltHeight: 1 };
  /** What stands out behind the rear panel, inside the length. */
  const reach = reachCarRear(rear, build);
  const wheelhouse = (
    id: "frontWheelhouse" | "rearWheelhouse",
    end: string,
  ): Row => ({
    terms: { [id]: 1, wheelInset: -1, tyreWidth: -1 },
    minimum: sum<never>(build.hub.cap, build.sheet.liner),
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
      minimum: sum<never>(sum<never>(reach, build.sheet.rear), build.sheet.liner),
      reason: "The rear wheel arch ends ahead of the rear panel.",
    },
    {
      terms: { doorAxle: 1, ...ARCH },
      minimum: build.sheet.liner,
      reason: "The front door hangs behind the front wheel arch.",
    },
    {
      terms: { ...belt, bonnetDrop: -1, bumperTop: -1 },
      minimum: build.sheet.liner,
      reason: "The bonnet's leading edge lies over the bumper.",
    },
    {
      terms: { ...belt, [sliding ? "sideStep" : "floorHeight"]: -1, windowHeight: -1 },
      minimum: 0,
      reason: "A side window goes down into its door.",
    },
    {
      terms: {
        height: 1,
        windowHeight: -1,
        ...(rear === "bed" ? { bedFloor: -1, bedDepth: -1 } : { beltHeight: -1 }),
      },
      minimum: sum<never>(sum<never>(build.sheet.roof, build.sheet.liner), build.door.gap),
      reason: "The roof's rail lies over the side windows.",
    },
    wheelhouse("frontWheelhouse", "front"),
    wheelhouse("rearWheelhouse", "rear"),
    {
      terms: { ...belt, ...CROWN },
      minimum: build.sheet.liner,
      reason:
        rear === "bed"
          ? "The bed's rail lies over the wheel arch."
          : "The belt line lies over the wheel arch.",
    },
    ...(!parted
      ? [
          rows === 2
            ? {
                terms: { rearDoorAxle: -1, wheelDiameter: 0.5, wheelClearance: 1 },
                minimum: 0,
                reason: "The rear door ends over the rear wheel arch.",
              }
            : {
                terms: { wheelbase: 1, doorAxle: -1, frontDoor: -1, ...ARCH },
                minimum: build.sheet.liner,
                reason: "The doors end ahead of the rear wheel arch.",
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
            minimum: sum<never>(build.sheet.bumper, build.sheet.liner),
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
                  minimum: sum<never>(sum<never>(build.sheet.bumper, build.sheet.liner), scaled<never>(2, build.engine.gap)),
                  reason: "The engine has its room between the bumper and the firewall.",
                },
              ]
            : []),
        ]
      : []),
    ...(rear === "bed"
      ? [
          {
            terms: { bedWidth: 0.5, width: -0.5, rearWheelhouse: 1 },
            minimum: build.sheet.liner,
            reason: "The wheelhouses stand inside the bed.",
          },
        ]
      : []),
    ...(rear === "room" || (rear === "bed" && rows === 1)
      ? [
          {
            // The cab's end, or a sliding door's opening behind it, less the arch's front.
            terms: {
              wheelbase: 1,
              frontOverhang: 1,
              length: -1,
              [rear === "room" ? "loadLength" : "bedLength"]: 1,
              ...(sliding ? { sideDoorWidth: -1 } : {}),
              ...ARCH,
            },
            minimum: difference<never>(difference<never>(build.sheet.liner, build.sheet.rear), reach),
            reason: sliding
              ? "The sliding door's opening ends ahead of the rear wheelhouse."
              : "The cab ends ahead of the rear wheelhouse.",
          },
        ]
      : []),
    ...(sliding
      ? [
          {
            terms: { loadLength: 1, sideDoorWidth: -2 },
            minimum: sum<never>(build.sliding.arm.length, build.sliding.seal.lap),
            reason: "The sliding door's groove ends ahead of the rear doors.",
          },
          {
            terms: { sideStep: 1, sideDoorHeight: 1, beltHeight: -1 },
            minimum: sum<never>(build.sliding.groove, build.sliding.seal.lap),
            reason: "The sliding door's groove lies under the head of its opening.",
          },
        ]
      : []),
  ];
}

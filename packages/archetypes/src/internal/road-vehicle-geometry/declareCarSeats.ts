import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { declareBoxes } from "../vehicle-structures/declareBoxes";
import type { CarDimension } from "./CarDimension";
import type { ICarGroup } from "./ICarGroup";
import type { ICarLayout } from "./ICarLayout";
import { shiftCarAnchor } from "./shiftCarAnchor";
import { sitting } from "../contact-surfaces/sitting";

type Bind<T> = IAutoMovieModelDeclaration.IBind<T, CarDimension>;

const UP = { x: 0, y: 1, z: 0 };

/**
 * The front pair of seats and, where there is a second row, the rear bench, each with
 * its reclining back.
 */
export function declareCarSeats(
  l: ICarLayout,
  reclines: boolean,
): ICarGroup {
  const row = shiftCarAnchor;
  const seats = [
    {
      id: "driverSeat",
      name: "driver",
      x: l.driver,
      at: l.at.seat,
      width: l.build.seat.width,
      holds: {
        footrests: { left: "driverLeftRest", right: "accelerator" },
        handholds: { right: "rightSteeringGrip" },
      },
    },
    {
      id: "passengerSeat",
      name: "passenger",
      x: l.passenger,
      at: l.at.seat,
      width: l.build.seat.width,
      holds: {
        footrests: { left: "passengerLeftRest", right: "passengerRightRest" },
      },
    },
    {
      id: "rearSeat",
      name: "rear",
      x: 0,
      at: l.at.rearSeat,
      width: bench(l),
      holds: {},
    },
  ] as const;
  const rows = seats.slice(0, l.body.rows === 2 ? 3 : 2);
  const cushionTop: Bind<number> = {
    operator: "-",
    left: l.cushion,
    right: l.floor,
  };
  return {
    ...declareBoxes<CarDimension>(
      rows.flatMap(({ name, x, at, width }) => [
        {
          id: `cushion-${name}`,
          size: [width, l.build.seat.cushion, l.build.seat.depth] as const,
          // The seating reference lies a back's offset ahead of the cushion's
          // rear edge.
          on: row(at, {
            x,
            y: cushionTop,
            z: -l.build.seat.offset,
          }),
          by: { y: "max", z: "min" } as const,
          ...l.looks.cloth,
        },
        {
          id: `backrest-${name}`,
          size: [width, l.build.seat.backHeight, l.build.seat.backDepth] as const,
          on: {
            part: `cushion-${name}`,
            align: { y: "max", z: "min" },
          } as const,
          by: { y: "min", z: "max" } as const,
          ...l.looks.cloth,
        },
      ]),
    ),
    // A back whose recline is 0 does not recline, so it has no hinge.
    joints:
      reclines
        ? rows.map(({ id, name }) => ({
            id: `${id}Back` as const,
            kind: "hinge",
            at: {
              part: `backrest-${name}`,
              align: { y: "min", z: "max" },
              facing: { out: { x: -1, y: 0, z: 0 }, along: UP },
            },
            carries: [`backrest-${name}`],
            rides: null,
            travel: l.d.recline,
          }))
        : [],
    sites: [
      ...rows.map(({ id, name, width, holds }) => (sitting({
        id,
        at: {
          part: `cushion-${name}`,
          align: { y: "max" as const, z: "max" as const },
        },
        depth: l.build.seat.depth,
        width,
        back: l.build.seat.backHeight,
        ...holds,
      }))),
      {
        // The top of the front passenger's backrest.
        id: "passengerSeatBackTop",
        at: { part: "backrest-passenger", align: { y: "max" } },
        width: seats[1].width,
        depth: l.build.seat.backDepth,
      },
    ],
  };
}

/**
 * The rear bench's width: between the wheelhouses, which rise beside its back, or before a
 * partition, which has them behind it, between the belts' reels.
 */
function bench(l: ICarLayout): Bind<number> {
  const { besideReel, besideWheelhouse } = l.build.seat;
  if (l.body.rear === "room")
    return difference(l.d.width, 2 * (l.build.belt.inside + besideReel));
  return l.body.rear === "bed"
    ? difference(l.d.bedWidth, 2 * besideReel)
    : scaled(2, difference(l.arch.inside.rear, besideWheelhouse));
}

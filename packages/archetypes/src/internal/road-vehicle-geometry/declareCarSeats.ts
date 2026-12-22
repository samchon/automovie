import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import type { CarDimension } from "./CarDimension";
import { declareBoxes } from "../vehicle-structures/declareBoxes";
import { CAR_LOOKS } from "./CAR_LOOKS";
import { CAR_RECIPE_BACK_DEPTH } from "./CAR_RECIPE_BACK_DEPTH";
import { CAR_RECIPE_BACK_HEIGHT } from "./CAR_RECIPE_BACK_HEIGHT";
import { CAR_RECIPE_BACK_OFFSET } from "./CAR_RECIPE_BACK_OFFSET";
import { CAR_RECIPE_ROW_PITCH } from "./CAR_RECIPE_ROW_PITCH";
import type { ICarGroup } from "./ICarGroup";
import type { ICarLayout } from "./ICarLayout";
import { shiftCarAnchor } from "./shiftCarAnchor";

type Bind<T> = IAutoMovieModelDeclaration.IBind<T, CarDimension>;

const UP = { x: 0, y: 1, z: 0 };

/** A seat cushion's depth, metres. */
const DEPTH = 0.48;

/**
 * The front pair of seats and, except in a van, the rear bench, each with its
 * reclining back.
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
      width: 0.5,
      holds: {
        footrests: { left: "driverLeftRest", right: "accelerator" },
        handholds: { right: "rightSteeringGrip" },
      },
    },
    {
      id: "passengerSeat",
      name: "passenger",
      x: -l.driver,
      at: l.at.seat,
      width: 0.5,
      holds: {
        footrests: { left: "passengerLeftRest", right: "passengerRightRest" },
      },
    },
    {
      id: "rearSeat",
      name: "rear",
      x: 0,
      at: row(l.at.seat, { z: -CAR_RECIPE_ROW_PITCH }),
      width: { operator: "-", left: l.d.width, right: 0.3 },
      holds: {},
    },
  ] as const;
  const rows = seats.slice(0, l.kind === "van" ? 2 : 3);
  const cushionTop: Bind<number> = { operator: "-", left: l.cushion, right: l.floor };
  return {
    ...declareBoxes<CarDimension>(
      rows.flatMap(({ name, x, at, width }) => [
        {
          id: `cushion-${name}`,
          size: [width, 0.12, DEPTH] as const,
          // The seating reference lies a back's offset ahead of the cushion's
          // rear edge.
          on: row(at, {
            x,
            y: cushionTop,
            z: -CAR_RECIPE_BACK_OFFSET,
          }),
          by: { y: "max", z: "min" } as const,
          ...CAR_LOOKS.cloth,
        },
        {
          id: `backrest-${name}`,
          size: [width, CAR_RECIPE_BACK_HEIGHT, CAR_RECIPE_BACK_DEPTH] as const,
          on: {
            part: `cushion-${name}`,
            align: { y: "max", z: "min" },
          } as const,
          by: { y: "min", z: "max" } as const,
          ...CAR_LOOKS.cloth,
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
      ...rows.map(({ id, name, width, holds }) => ({
        id,
        kind: "seat" as const,
        at: {
          part: `cushion-${name}`,
          align: { y: "max" as const, z: "max" as const },
        },
        depth: DEPTH,
        width,
        back: CAR_RECIPE_BACK_HEIGHT,
        ...holds,
      })),
      {
        // A reversing driver lays a hand here.
        id: "passengerSeatBackTop",
        kind: "surface",
        at: { part: "backrest-passenger", align: { y: "max" } },
        width: seats[1].width,
        depth: CAR_RECIPE_BACK_DEPTH,
      },
    ],
  };
}

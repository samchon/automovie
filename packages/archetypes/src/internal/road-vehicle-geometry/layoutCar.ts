import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { CarDimension } from "./CarDimension";
import type { ICarBuild } from "./ICarBuild";
import type { ICarLayout } from "./ICarLayout";
import type { ICarTraits } from "./ICarTraits";
import { reachCarRear } from "./reachCarRear";
import { shiftCarAnchor } from "./shiftCarAnchor";

/** The references that a car's dimensions fix, and its stations as places. */
export function layoutCar(
  body: ICarTraits,
  side: ICarLayout["side"],
  d: ICarLayout["d"],
  build: ICarBuild,
  looks: ICarLayout["looks"],
): ICarLayout {
  const { rows, rear: behind, parted } = body;
  // A sliding door's step is the floor behind it.
  const floor: Bind<number> = body.sliding ? d.sideStep : d.floorHeight;
  const half = scaled(0.5, d.width);
  const axle = scaled(0.5, d.wheelbase);
  const wheel = scaled(0.5, d.wheelDiameter);
  const radius = sum(wheel, d.wheelClearance);
  // An arch's sides stand up from the floor, however low the axle is.
  const height: Bind<number> = {
    operator: "max",
    left: sum(wheel, d.bumpTravel),
    right: sum(floor, build.sheet.liner),
  };
  // A bed's rail is the belt of its cab.
  const belt: Bind<number> = behind === "bed"
    ? sum(d.bedFloor, d.bedDepth)
    : d.beltHeight;

  const front = sum(axle, d.frontOverhang);
  // The lenses and the handles lie inside the length.
  const nose = difference(front, build.lamps.proud);
  const rear = difference(
    front,
    difference(d.length, reachCarRear(behind, build)),
  );
  const hinge = difference(axle, d.doorAxle);
  // A load floor's clear length lies inside the rear panel.
  const inner = sum(rear, build.sheet.rear);
  const cab: Bind<number> =
    behind === "room"
      ? sum(inner, d.loadLength)
      : behind === "bed"
        ? sum(inner, d.bedLength)
        : rows === 2
          ? difference(d.rearDoorAxle, axle)
          : difference(hinge, d.frontDoor);
  const pillar: Bind<number> = rows === 2
    ? difference(hinge, d.frontDoor)
    : cab;
  const back: Bind<number> = behind === "room" ? inner : cab;
  // A partition takes the place of the last row's rear jamb.
  const doorEnd: Bind<number> = parted ? sum(cab, build.sheet.partition) : cab;

  const station = (z: Bind<number>): Bind<IAutoMovieModelAnchor> => ({
    part: null,
    offset: { y: floor, z },
  });
  // The seating reference before a partition lies where the back, reclined the
  // most, just clears it: from the back's upper rear corner a gap ahead of the
  // partition's cab face, back down its length to the hinge, and down to the
  // floor's plane.
  const face = station(sum(cab, sum<never>(build.sheet.partition, build.seat.gap)));
  const reclined: Bind<IAutoMovieModelAnchor> = {
    part: null,
    cast: {
      from: {
        ...face,
        turn: { x: scaled(-1, d.recline) },
        reach: { y: scaled<never>(-1, build.seat.backHeight), z: build.seat.backDepth },
      },
      toward: { x: 0, y: 1, z: 0 },
      stop: { plane: face, behind: true },
    },
    offset: { z: build.seat.offset },
  };
  // A partition holds the last row of seats before it.
  const seat: Bind<IAutoMovieModelAnchor> = !parted
    ? station(sum(pillar, d.pillarSeat))
    : rows === 2
      ? shiftCarAnchor(reclined, { z: d.rowPitch })
      : reclined;
  return {
    body,
    side,
    d,
    build,
    looks,
    half,
    floor,
    belt,
    top: d.height,
    driver: scaled(side, d.occupantOffset),
    passenger: scaled(-side, d.occupantOffset),
    cushion: difference(sum(floor, d.seatHeight), d.hipAboveSeat),
    pedal: d.pedalPlane,
    arch: {
      radius,
      height,
      crown: sum(height, sum(radius, build.sheet.liner)),
      front: axle,
      rear: scaled(-0.5, d.wheelbase),
      inside: {
        front: difference(half, d.frontWheelhouse),
        rear: difference(half, d.rearWheelhouse),
      },
    },
    z: { front, nose, rear, hinge, pillar, cab, back, doorEnd },
    at: {
      rear: station(rear),
      hinge: station(hinge),
      pillar: station(pillar),
      cab: station(cab),
      back: station(back),
      doorEnd: station(doorEnd),
      firewall: shiftCarAnchor(seat, { z: d.footwell }),
      seat,
      rearSeat: parted ? reclined : station(sum(back, d.rearSeatPillar)),
    },
  };
}

type Bind<T> = IAutoMovieModelDeclaration.IBind<T, CarDimension>;

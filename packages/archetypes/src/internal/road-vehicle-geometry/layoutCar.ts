import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";
import type { CarDimension } from "./CarDimension";

import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { CAR_RECIPE_BACK_DEPTH } from "./CAR_RECIPE_BACK_DEPTH";
import { CAR_RECIPE_BACK_HEIGHT } from "./CAR_RECIPE_BACK_HEIGHT";
import { CAR_RECIPE_BACK_OFFSET } from "./CAR_RECIPE_BACK_OFFSET";
import { CAR_RECIPE_PARTITION } from "./CAR_RECIPE_PARTITION";
import { CAR_RECIPE_PARTITION_GAP } from "./CAR_RECIPE_PARTITION_GAP";
import { CAR_RECIPE_REAR_PANEL } from "./CAR_RECIPE_REAR_PANEL";
import { CAR_SHEETS } from "./CAR_SHEETS";
import type { ICarLayout } from "./ICarLayout";
import { shiftCarAnchor } from "./shiftCarAnchor";

type Bind<T> = IAutoMovieModelDeclaration.IBind<T, CarDimension>;

/** The references that a car's dimensions fix, and its stations as places. */
export function layoutCar(
  kind: ICarLayout["kind"],
  side: ICarLayout["side"],
  d: ICarLayout["d"],
): ICarLayout {
  const floor: Bind<number> = kind === "van" ? d.sideStep : d.floorHeight;
  const half = scaled(0.5, d.width);
  const axle = scaled(0.5, d.wheelbase);
  const wheel = scaled(0.5, d.wheelDiameter);
  const radius = sum(wheel, d.wheelClearance);
  // An arch's sides stand up from the floor, however low the axle is.
  const height: Bind<number> = {
    operator: "max",
    left: sum(wheel, d.bumpTravel),
    right: sum(floor, CAR_SHEETS.liner),
  };
  // A pickup's belt is its bed's rail.
  const belt: Bind<number> = kind === "pickup" ? sum(d.bedFloor, d.bedDepth) : d.beltHeight;

  const front = sum(axle, d.frontOverhang);
  const rear = difference(front, d.length);
  const hinge = difference(axle, d.doorAxle);
  // Both commercial bodies state the clear floor length inside the rear panel.
  const inner = sum(rear, CAR_RECIPE_REAR_PANEL);
  const pillar: Bind<number> =
    kind === "van" ? sum(inner, d.loadLength) : difference(hinge, d.frontDoor);
  const back: Bind<number> =
    kind === "van"
      ? inner
      : kind === "pickup"
        ? sum(inner, d.bedLength)
        : difference(d.rearDoorAxle, axle);
  // The cab partition takes the place of the last row's rear jamb.
  const doorEnd: Bind<number> =
    kind === "van"
      ? sum(pillar, CAR_RECIPE_PARTITION)
      : kind === "pickup"
        ? sum(back, CAR_RECIPE_PARTITION)
        : back;

  const station = (z: Bind<number>): Bind<IAutoMovieModelAnchor> => ({
    part: null,
    offset: { y: floor, z },
  });
  // The seating reference before a partition lies where the back, reclined the
  // most, just clears it: from the back's upper rear corner a gap ahead of the
  // partition's cab face, back down its length to the hinge, and down to the
  // floor's plane.
  const face = station(
    sum(kind === "pickup" ? back : pillar, CAR_RECIPE_PARTITION + CAR_RECIPE_PARTITION_GAP),
  );
  const reclined: Bind<IAutoMovieModelAnchor> = {
    part: null,
    cast: {
      from: {
        ...face,
        turn: { x: scaled(-1, d.recline) },
        reach: { y: -CAR_RECIPE_BACK_HEIGHT, z: CAR_RECIPE_BACK_DEPTH },
      },
      toward: { x: 0, y: 1, z: 0 },
      stop: { plane: face, behind: true },
    },
    offset: { z: CAR_RECIPE_BACK_OFFSET },
  };
  // Commercial vehicles seat their last row against the partition.
  const seat: Bind<IAutoMovieModelAnchor> =
    kind === "van"
      ? reclined
      : kind === "pickup"
        ? shiftCarAnchor(reclined, { z: d.rowPitch })
        : station(sum(pillar, d.pillarSeat));
  return {
    kind,
    side,
    d,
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
      crown: sum(height, sum(radius, CAR_SHEETS.liner)),
      front: axle,
      rear: scaled(-0.5, d.wheelbase),
      inside: {
        front: difference(half, d.frontWheelhouse),
        rear: difference(half, d.rearWheelhouse),
      },
    },
    z: { front, rear, hinge, pillar, back, doorEnd },
    at: {
      rear: station(rear),
      hinge: station(hinge),
      pillar: station(pillar),
      back: station(back),
      doorEnd: station(doorEnd),
      firewall: shiftCarAnchor(seat, { z: d.footwell }),
      seat,
      rearSeat: kind === "pickup" ? reclined : station(sum(back, d.rearSeatPillar)),
    },
  };
}

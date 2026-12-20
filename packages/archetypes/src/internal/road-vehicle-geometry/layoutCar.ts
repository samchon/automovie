import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import type { CarDimension } from "./CarDimension";
import type { IAutoMovieModelAnchor } from "@automovie/interface";

import { CAR_RECIPE_BACK_DEPTH } from "./CAR_RECIPE_BACK_DEPTH";
import { CAR_RECIPE_BACK_HEIGHT } from "./CAR_RECIPE_BACK_HEIGHT";
import { CAR_RECIPE_BACK_OFFSET } from "./CAR_RECIPE_BACK_OFFSET";
import { CAR_RECIPE_PARTITION } from "./CAR_RECIPE_PARTITION";
import { CAR_RECIPE_DOOR_AXLE } from "./CAR_RECIPE_DOOR_AXLE";
import { CAR_RECIPE_DOOR_LEAD } from "./CAR_RECIPE_DOOR_LEAD";
import { CAR_RECIPE_FLOOR } from "./CAR_RECIPE_FLOOR";
import { CAR_RECIPE_HIP } from "./CAR_RECIPE_HIP";
import { CAR_RECIPE_OCCUPANT } from "./CAR_RECIPE_OCCUPANT";
import { CAR_RECIPE_PILLAR_SGRP } from "./CAR_RECIPE_PILLAR_SGRP";
import { CAR_RECIPE_REAR_PANEL } from "./CAR_RECIPE_REAR_PANEL";
import { CAR_RECIPE_ROCKER } from "./CAR_RECIPE_ROCKER";
import { CAR_RECIPE_ROW_PITCH } from "./CAR_RECIPE_ROW_PITCH";
import { CAR_RECIPE_BELT } from "./CAR_RECIPE_BELT";
import type { ICarLayout } from "./ICarLayout";
import { shiftCarAnchor } from "./shiftCarAnchor";

type Bind<T> = IAutoMovieModelDeclaration.IBind<T, CarDimension>;

/** The references that a car's dimensions fix, and its stations as faces. */
export function layoutCar(
  kind: ICarLayout["kind"],
  side: ICarLayout["side"],
  d: ICarLayout["d"],
): ICarLayout {
  const overhang = d.frontOverhang;
  const floor: Bind<number> = kind === "van" ? d.sideStep : CAR_RECIPE_FLOOR;
  const half: Bind<number> = { operator: "*", left: 0.5, right: d.width };
  // A pickup's belt is its bed's rail.
  const belt: Bind<number> =
    kind === "pickup"
      ? { operator: "+", left: d.bedFloor, right: d.bedDepth }
      : { operator: "+", left: CAR_RECIPE_ROCKER, right: CAR_RECIPE_BELT };
  // The partition's load face stands 10 mm of running clearance ahead of it.
  const partition = CAR_RECIPE_PARTITION + 0.01;

  // The stations stand on the centre line at the cabin floor's height. The
  // rear ones follow the floor's rear face, the front ones the doors' hinge.
  const rear: Bind<IAutoMovieModelAnchor> = {
    part: "floor",
    align: { y: "max", z: "min" },
  };
  const hinge: Bind<IAutoMovieModelAnchor> = {
    part: null,
    offset: {
      y: floor,
      z: { operator: "-", left: { operator: "*", left: 0.5, right: d.wheelbase }, right: CAR_RECIPE_DOOR_AXLE },
    },
  };
  // The near front leaf, whose rear face is the pillar of the cars that have
  // doors behind it.
  const leaf: Bind<IAutoMovieModelAnchor> = {
    part: side > 0 ? "door-driver" : "door-passenger",
    align: { y: "min" },
    offset: { x: { operator: "*", left: -1, right: half } as const },
  };
  // Both commercial bodies specify the clear floor length inside the rear panel.
  const pillar: Bind<IAutoMovieModelAnchor> =
    kind === "van"
      ? shiftCarAnchor(rear, {
          z: { operator: "+", left: CAR_RECIPE_REAR_PANEL, right: d.loadLength },
        })
      : { ...leaf, align: { ...leaf.align, z: "min" } };
  const back: Bind<IAutoMovieModelAnchor> =
    kind === "van"
      ? shiftCarAnchor(rear, { z: CAR_RECIPE_REAR_PANEL })
      : kind === "pickup"
        ? shiftCarAnchor(rear, {
            z: { operator: "+", left: CAR_RECIPE_REAR_PANEL, right: d.bedLength },
          })
        : {
            part: "door-rear-left",
            align: { y: "min", z: "min" },
            offset: { x: { operator: "*", left: -1, right: half } as const },
          };
  // The partition's load face. The seating reference lies where the back,
  // reclined the most, just clears it: from the back's upper rear corner on the
  // face, back down its length to the hinge, and down to the floor's plane.
  const face: Bind<IAutoMovieModelAnchor> = shiftCarAnchor(
    kind === "pickup" ? back : pillar,
    { z: partition },
  );
  const reclined: Bind<IAutoMovieModelAnchor> = {
    part: null,
    cast: {
      from: {
        ...face,
        turn: { x: { operator: "*", left: -1, right: d.recline } },
        reach: { y: -CAR_RECIPE_BACK_HEIGHT, z: CAR_RECIPE_BACK_DEPTH },
      },
      toward: { x: 0, y: 1, z: 0 },
      stop: { plane: face, behind: true },
    },
    offset: { z: CAR_RECIPE_BACK_OFFSET },
  };
  return {
    kind,
    side,
    d,
    half,
    front: { operator: "+", left: { operator: "*", left: 0.5, right: d.wheelbase }, right: overhang },
    floor,
    belt,
    top: d.height,
    driver: side * CAR_RECIPE_OCCUPANT,
    cushion: { operator: "-", left: { operator: "+", left: floor, right: d.seatHeight }, right: CAR_RECIPE_HIP },
    pedal: d.pedalPlane,
    at: {
      rear,
      hinge,
      pillar,
      back,
      // The short van cab advances the firewall with the partition's face, so
      // the depressed pedal keeps its clearance.
      firewall: shiftCarAnchor(hinge, {
        z:
          kind === "van"
            ? { operator: "-", left: { operator: "+", left: CAR_RECIPE_DOOR_LEAD, right: partition }, right: CAR_RECIPE_PILLAR_SGRP }
            : CAR_RECIPE_DOOR_LEAD,
      }),
      // Commercial vehicles anchor the last row to the cab partition instead
      // of the middle pillar and keep the same row pitch.
      seat:
        kind === "van"
          ? reclined
          : kind === "pickup"
            ? shiftCarAnchor(reclined, { z: CAR_RECIPE_ROW_PITCH })
            : shiftCarAnchor(pillar, { z: CAR_RECIPE_PILLAR_SGRP }),
    },
  };
}

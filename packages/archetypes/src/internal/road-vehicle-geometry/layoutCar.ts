import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type { IAutoMovieModelAnchor } from "@automovie/interface";

import { combine } from "../model-laws/combine";
import { CAR_BANDS_DATA_SHARED } from "./CAR_BANDS_DATA_SHARED";
import { CAR_PEDAL_PLANE } from "./CAR_PEDAL_PLANE";
import { CAR_RECIPE_BACK_DEPTH } from "./CAR_RECIPE_BACK_DEPTH";
import { CAR_RECIPE_BACK_HEIGHT } from "./CAR_RECIPE_BACK_HEIGHT";
import { CAR_RECIPE_BACK_OFFSET } from "./CAR_RECIPE_BACK_OFFSET";
import { CAR_RECIPE_PARTITION } from "./CAR_RECIPE_PARTITION";
import { CAR_RECIPE_DOOR_AXLE } from "./CAR_RECIPE_DOOR_AXLE";
import { CAR_RECIPE_DOOR_LEAD } from "./CAR_RECIPE_DOOR_LEAD";
import { CAR_RECIPE_FLOOR } from "./CAR_RECIPE_FLOOR";
import { CAR_RECIPE_HIP } from "./CAR_RECIPE_HIP";
import { CAR_RECIPE_OCCUPANT } from "./CAR_RECIPE_OCCUPANT";
import { CAR_RECIPE_OVERHANG } from "./CAR_RECIPE_OVERHANG";
import { CAR_RECIPE_PILLAR_SGRP } from "./CAR_RECIPE_PILLAR_SGRP";
import { CAR_RECIPE_REAR_PANEL } from "./CAR_RECIPE_REAR_PANEL";
import { CAR_RECIPE_ROCKER } from "./CAR_RECIPE_ROCKER";
import { CAR_RECIPE_ROW_PITCH } from "./CAR_RECIPE_ROW_PITCH";
import { CAR_RECIPE_BELT } from "./CAR_RECIPE_BELT";
import type { ICarLayout } from "./ICarLayout";
import { shiftCarAnchor } from "./shiftCarAnchor";

/** The references that a car's dimensions fix, and its stations as faces. */
export function layoutCar(
  kind: ICarLayout["kind"],
  side: ICarLayout["side"],
  d: ICarLayout["d"],
): ICarLayout {
  // A model whose front overhang was read stands on it; any other takes the
  // measured sedan's share of its overhangs.
  const overhang: number =
    (d.frontOverhang as number | undefined) ??
    combine([
      CAR_RECIPE_OVERHANG,
      combine([1, d.length], [-1, d.wheelbase]),
    ]);
  const floor: number = kind === "van" ? d.sideStep : CAR_RECIPE_FLOOR;
  const half: number = combine([0.5, d.width]);
  // A pickup's belt is its bed's rail.
  const belt: number =
    kind === "pickup"
      ? combine([1, d.bedFloor], [1, d.bedDepth])
      : combine([1, CAR_RECIPE_ROCKER], [1, CAR_RECIPE_BELT]);
  // The partition's load face stands 10 mm of running clearance ahead of it.
  const partition: number = combine([1, CAR_RECIPE_PARTITION], [1, 0.01]);

  // The stations stand on the centre line at the cabin floor's height. The
  // rear ones follow the floor's rear face, the front ones the doors' hinge.
  const rear: IAutoMovieModelAnchor = {
    part: "floor",
    align: { y: "max", z: "min" },
  };
  const hinge: IAutoMovieModelAnchor = {
    part: null,
    offset: {
      y: floor,
      z: combine([0.5, d.wheelbase], [-1, CAR_RECIPE_DOOR_AXLE]),
    },
  };
  // The near front leaf, whose rear face is the pillar of the cars that have
  // doors behind it.
  const leaf: IAutoMovieModelAnchor = {
    part: side > 0 ? "door-driver" : "door-passenger",
    align: { y: "min" },
    offset: { x: -half },
  };
  // Both commercial bodies specify the clear floor length inside the rear panel.
  const pillar: IAutoMovieModelAnchor =
    kind === "van"
      ? shiftCarAnchor(rear, {
          z: combine([1, CAR_RECIPE_REAR_PANEL], [1, d.loadLength]),
        })
      : { ...leaf, align: { ...leaf.align, z: "min" } };
  const back: IAutoMovieModelAnchor =
    kind === "van"
      ? shiftCarAnchor(rear, { z: CAR_RECIPE_REAR_PANEL })
      : kind === "pickup"
        ? shiftCarAnchor(rear, {
            z: combine([1, CAR_RECIPE_REAR_PANEL], [1, d.bedLength]),
          })
        : {
            part: "door-rear-left",
            align: { y: "min", z: "min" },
            offset: { x: -half },
          };
  // The partition's load face. The seating reference lies where the back,
  // reclined the most, just clears it: from the back's upper rear corner on the
  // face, back down its length to the hinge, and down to the floor's plane.
  const face: IAutoMovieModelAnchor = shiftCarAnchor(
    kind === "pickup" ? back : pillar,
    { z: partition },
  );
  const reclined: IAutoMovieModelAnchor = {
    part: null,
    cast: {
      from: {
        ...face,
        turn: { x: -CAR_BANDS_DATA_SHARED.recline.maximum },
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
    front: combine([0.5, d.wheelbase], [1, overhang]),
    floor,
    belt,
    top: d.height,
    driver: combine([side, CAR_RECIPE_OCCUPANT]),
    cushion: combine([1, floor], [1, d.seatHeight], [-1, CAR_RECIPE_HIP]),
    pedal: AutoMovieCoreModelCompiler.derive(CAR_PEDAL_PLANE, {
      seatHeight: d.seatHeight,
    }),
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
            ? combine(
                [1, CAR_RECIPE_DOOR_LEAD],
                [1, partition],
                [-1, CAR_RECIPE_PILLAR_SGRP],
              )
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

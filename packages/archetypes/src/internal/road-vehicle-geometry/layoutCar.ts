import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import { CAR_RECIPE_BALL } from "./CAR_RECIPE_BALL";
import { CAR_RECIPE_BELT } from "./CAR_RECIPE_BELT";
import { CAR_RECIPE_DOOR_AXLE } from "./CAR_RECIPE_DOOR_AXLE";
import { CAR_RECIPE_DOOR_LEAD } from "./CAR_RECIPE_DOOR_LEAD";
import { CAR_RECIPE_DOOR_SPAN } from "./CAR_RECIPE_DOOR_SPAN";
import { CAR_RECIPE_FLOOR } from "./CAR_RECIPE_FLOOR";
import { CAR_RECIPE_HIP } from "./CAR_RECIPE_HIP";
import { CAR_RECIPE_OCCUPANT } from "./CAR_RECIPE_OCCUPANT";
import { CAR_RECIPE_OVERHANG } from "./CAR_RECIPE_OVERHANG";
import { CAR_RECIPE_PARTITION_SEAT } from "./CAR_RECIPE_PARTITION_SEAT";
import { CAR_RECIPE_PILLAR_SGRP } from "./CAR_RECIPE_PILLAR_SGRP";
import { CAR_RECIPE_REAR_DOOR } from "./CAR_RECIPE_REAR_DOOR";
import { CAR_RECIPE_REAR_PANEL } from "./CAR_RECIPE_REAR_PANEL";
import { CAR_RECIPE_ROCKER } from "./CAR_RECIPE_ROCKER";
import { CAR_RECIPE_ROW_PITCH } from "./CAR_RECIPE_ROW_PITCH";
import { CAR_RECIPE_WINDOW } from "./CAR_RECIPE_WINDOW";
import type { ICarLayout } from "./ICarLayout";
import { pedalPlaneCarRecipe } from "./pedalPlaneCarRecipe";
import { seatAftCarRecipe } from "./seatAftCarRecipe";

/** The planes and the seating package that a car's dimensions fix. */
export function layoutCar(
  kind: ICarLayout["kind"],
  side: ICarLayout["side"],
  d: ICarLayout["d"],
): ICarLayout {
  // A model whose front overhang was read stands on it; any other takes the
  // measured sedan's share of its overhangs.
  const overhang: number =
    (d.frontOverhang as number | undefined) ??
    (d.length - d.wheelbase) * CAR_RECIPE_OVERHANG;
  const front: number = d.wheelbase / 2 + overhang;
  const rear: number = front - d.length;
  const floor: number = kind === "van" ? d.sideStep : CAR_RECIPE_FLOOR;
  const door: number = d.wheelbase / 2 - CAR_RECIPE_DOOR_AXLE;

  // Both commercial bodies specify the clear floor length inside the rear panel.
  const inside: number = rear + CAR_RECIPE_REAR_PANEL;
  const pillar: number =
    kind === "van" ? inside + d.loadLength : door - CAR_RECIPE_DOOR_SPAN;
  const back: number =
    kind === "van"
      ? inside
      : kind === "pickup"
        ? inside + d.bedLength
        : door - CAR_RECIPE_REAR_DOOR;
  // A pickup's belt is its bed's rail.
  const belt: number =
    kind === "pickup"
      ? d.bedFloor + d.bedDepth
      : CAR_RECIPE_ROCKER + CAR_RECIPE_BELT;

  // Commercial vehicles anchor the last row to the cab partition instead of
  // the middle pillar and keep the same row pitch.
  const seat: number =
    kind === "van"
      ? pillar + CAR_RECIPE_PARTITION_SEAT
      : kind === "pickup"
        ? back + CAR_RECIPE_PARTITION_SEAT + CAR_RECIPE_ROW_PITCH
        : pillar + CAR_RECIPE_PILLAR_SGRP;

  // SAE J1516: the ball of foot lies its tool reference distance ahead of the
  // seating reference point, and the heel point 203 mm back down the pedal
  // plane from it.
  const pedal: number = pedalPlaneCarRecipe(d.seatHeight);
  const ball: number = seat + seatAftCarRecipe(d.seatHeight);
  return {
    kind,
    side,
    d,
    half: d.width / 2,
    front,
    rear,
    floor,
    belt,
    window: belt + CAR_RECIPE_WINDOW,
    top: d.height,
    door,
    pillar,
    back,
    // The short van cab advances the firewall with the seating reference, so
    // the depressed pedal keeps its clearance.
    firewall:
      door +
      CAR_RECIPE_DOOR_LEAD +
      (kind === "van" ? CAR_RECIPE_PARTITION_SEAT - CAR_RECIPE_PILLAR_SGRP : 0),
    driver: side * CAR_RECIPE_OCCUPANT,
    seat,
    cushion: floor + d.seatHeight - CAR_RECIPE_HIP,
    pedal,
    ball,
    heel: ball - CAR_RECIPE_BALL * Math.cos(pedal * AutoMovieArchetypeUnits.DEGREE),
  };
}

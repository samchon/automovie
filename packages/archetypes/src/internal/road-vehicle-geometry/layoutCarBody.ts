import { AutoMovieCoreVector3 } from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeCar } from "../../vehicles/land/AutoMovieArchetypeCar";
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
import { CAR_RECIPE_WHEEL_AFT } from "./CAR_RECIPE_WHEEL_AFT";
import { CAR_RECIPE_WHEEL_HEIGHT } from "./CAR_RECIPE_WHEEL_HEIGHT";
import { CAR_RECIPE_WINDOW } from "./CAR_RECIPE_WINDOW";
import type { ICarBodyLayout } from "./ICarBodyLayout";
import { pedalPlaneCarRecipe } from "./pedalPlaneCarRecipe";
import { seatAftCarRecipe } from "./seatAftCarRecipe";

/**
 * The layout of a car from its class, its driving side and its dimensions.
 *
 * @param kind The class.
 * @param side The driver's side, 1 or -1.
 * @param d The drawn dimensions.
 * @returns The layout.
 */
export function layoutCarBody(
  kind: AutoMovieArchetypeCar.Kind,
  side: number,
  d: Readonly<Partial<Record<AutoMovieArchetypeCar.Dimension, number>>>,
): ICarBodyLayout {
  const wheelbase: number = d.wheelbase!;
  // A model whose front overhang was read stands on it; any other takes the measured sedan's share of its overhangs.
  const front: number =
    d.frontOverhang === undefined
      ? wheelbase / 2 + (d.length! - wheelbase) * CAR_RECIPE_OVERHANG
      : wheelbase / 2 + d.frontOverhang;
  const rear: number = front - d.length!;
  const floor: number = kind === "van" ? d.sideStep! : CAR_RECIPE_FLOOR;

  // The front hinge follows the axle. The van's partition replaces its
  // middle pillar and the loading length determines its cargo face.
  const door: number = wheelbase / 2 - CAR_RECIPE_DOOR_AXLE;
  // Both commercial bodies specify the clear floor length inside the rear panel.
  const inside: number = rear + CAR_RECIPE_REAR_PANEL;
  const pillar: number =
    kind === "van" ? inside + d.loadLength! : door - CAR_RECIPE_DOOR_SPAN;
  const back: number =
    kind === "van"
      ? inside
      : kind === "pickup"
        ? inside + d.bedLength!
        : door - CAR_RECIPE_REAR_DOOR;
  // Translate the seating package and its controls together, preserving
  // the front-to-rear row pitch and all seat-relative reach distances.
  const sz: number =
    kind === "van"
      ? pillar + CAR_RECIPE_PARTITION_SEAT
      : kind === "pickup"
        ? back + CAR_RECIPE_PARTITION_SEAT + CAR_RECIPE_ROW_PITCH
        : pillar + CAR_RECIPE_PILLAR_SGRP;
  const sy: number = floor + d.seatHeight!;
  const sx: number = side * CAR_RECIPE_OCCUPANT;

  // SAE J1516: the ball of foot lies its tool reference distance ahead of the seating reference point, and the heel point 203 mm back down the pedal plane from it.
  const pedal: number = pedalPlaneCarRecipe(d.seatHeight!);
  const slope: number = pedal * AutoMovieArchetypeUnits.DEGREE;
  const ball: IAutoMovieVector3 = AutoMovieCoreVector3.create(
    sx,
    floor + CAR_RECIPE_BALL * Math.sin(slope),
    sz + seatAftCarRecipe(d.seatHeight!),
  );
  const heel: IAutoMovieVector3 = AutoMovieCoreVector3.create(
    sx,
    floor,
    ball.z - CAR_RECIPE_BALL * Math.cos(slope),
  );

  // The steering wheel from the ball of foot and the heel point; the firewall ahead of the front doors.
  const wheel: IAutoMovieVector3 = AutoMovieCoreVector3.create(
    sx,
    heel.y + CAR_RECIPE_WHEEL_HEIGHT,
    ball.z - CAR_RECIPE_WHEEL_AFT,
  );
  // Only the short van cab needs extra space for the depressed pedal.
  const firewall: number =
    door + CAR_RECIPE_DOOR_LEAD +
    (kind === "van" ? CAR_RECIPE_PARTITION_SEAT - CAR_RECIPE_PILLAR_SGRP : 0);

  // The belt line from the rocker's lower edge and the windows' top above it, as the measured sedan has them; a pickup's belt is its bed's rail.
  const belt: number =
    kind === "pickup"
      ? d.bedFloor! + d.bedDepth!
      : CAR_RECIPE_ROCKER + CAR_RECIPE_BELT;
  return {
    kind,
    side,
    d,
    half: d.width! / 2,
    front,
    rear,
    floor,
    belt,
    window: belt + CAR_RECIPE_WINDOW,
    top: d.height!,
    firewall,
    pillar,
    back,
    reference: AutoMovieCoreVector3.create(sx, sy, sz),
    heel,
    ball,
    pedal,
    wheel,
    door,
    surface: sy - CAR_RECIPE_HIP,
  };
}

import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieArchetypeUnits } from "../../../core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeCar } from "../../../vehicles/AutoMovieArchetypeCar";
import * as CarRecipe from "../CarRecipe";

import type { ILayout } from "./ILayout";

/**
 * The layout of a car from its class, its driving side and its dimensions.
 * Parameter kind: The class.
 * Parameter side: The driver's side, 1 or -1.
 * Parameter d: The drawn dimensions.
 * Returns: The layout.
 */
export function layout(
  kind: AutoMovieArchetypeCar.Kind,
  side: number,
  d: Readonly<Partial<Record<AutoMovieArchetypeCar.Dimension, number>>>,
): ILayout {
  const wheelbase: number = d.wheelbase!;
  // A model whose front overhang was read stands on it; any other takes the measured sedan's share of its overhangs.
  const front: number =
    d.frontOverhang === undefined
      ? wheelbase / 2 + (d.length! - wheelbase) * CarRecipe.OVERHANG
      : wheelbase / 2 + d.frontOverhang;
  const rear: number = front - d.length!;
  const floor: number = kind === "van" ? d.sideStep! : CarRecipe.FLOOR;

  // The front doors from the front axle, the middle pillar their span behind, and the seating reference point just ahead of the pillar, as the measured sedans have them; a pickup takes the same cabin. A van's middle pillar is its bulkhead, which its sheet places by the load length ahead of the rear doors' inner face, their 0.04 m panel inside the rear: a van's cab partition is its B-pillar line, and no source read gives the Transit's front-door or B-pillar station (three searches recorded), so the station is derived from the bulkhead rather than borrowed from the sedans, whose door chain would put the pillar 75.6 mm behind the read bulkhead.
  const door: number = wheelbase / 2 - CarRecipe.DOOR_AXLE;
  // A van's rear doors' inner face, their 0.04 m panel inside the rear.
  const inside: number = rear + 0.04;
  const pillar: number =
    kind === "van" ? inside + d.loadLength! : door - CarRecipe.DOOR_SPAN;
  const sz: number = pillar + CarRecipe.PILLAR_SGRP;
  const sy: number = floor + d.seatHeight!;
  const sx: number = side * CarRecipe.OCCUPANT;

  // SAE J1516: the ball of foot lies its tool reference distance ahead of the seating reference point, and the heel point 203 mm back down the pedal plane from it.
  const pedal: number = CarRecipe.pedalPlane(d.seatHeight!);
  const slope: number = pedal * AutoMovieArchetypeUnits.DEGREE;
  const ball: IAutoMovieVector3 = AutoMovieEngineVector3.create(
    sx,
    floor + CarRecipe.BALL * Math.sin(slope),
    sz + CarRecipe.seatAft(d.seatHeight!),
  );
  const heel: IAutoMovieVector3 = AutoMovieEngineVector3.create(
    sx,
    floor,
    ball.z - CarRecipe.BALL * Math.cos(slope),
  );

  // The steering wheel from the ball of foot and the heel point; the firewall ahead of the front doors.
  const wheel: IAutoMovieVector3 = AutoMovieEngineVector3.create(
    sx,
    heel.y + CarRecipe.WHEEL_HEIGHT,
    ball.z - CarRecipe.WHEEL_AFT,
  );
  const firewall: number = door + CarRecipe.DOOR_LEAD;

  // The belt line from the rocker's lower edge and the windows' top above it, as the measured sedan has them; a pickup's belt is its bed's rail.
  const belt: number =
    kind === "pickup"
      ? d.bedFloor! + d.bedDepth!
      : CarRecipe.ROCKER + CarRecipe.BELT;
  return {
    kind,
    side,
    d,
    half: d.width! / 2,
    front,
    rear,
    floor,
    belt,
    window: belt + CarRecipe.WINDOW,
    top: d.height!,
    firewall,
    pillar,
    back:
      kind === "van"
        ? inside
        : kind === "pickup"
          ? rear + d.bedLength!
          : door - CarRecipe.REAR_DOOR,
    reference: AutoMovieEngineVector3.create(sx, sy, sz),
    heel,
    ball,
    pedal,
    wheel,
    door,
    surface: sy - CarRecipe.HIP,
  };
}

import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeCar } from "../../vehicles/AutoMovieArchetypeCar";

export namespace CarRecipe {
  export const KINDS: readonly AutoMovieArchetypeCar.Kind[] = [
    "sedan",
    "hatchback",
    "van",
    "pickup",
  ];

  export const UNITS: Readonly<
    Record<AutoMovieArchetypeCar.Dimension, AutoMovieArchetypeDrawSession.Unit>
  > = {
    length: "m",
    width: "m",
    height: "m",
    wheelbase: "m",
    wheelDiameter: "m",
    seatHeight: "m",
    steeringDiameter: "m",
    steeringAngle: "degrees",
    steeringRatio: "",
    lockTurns: "",
    doorSwing: "degrees",
    pedalTravel: "m",
    bonnetSwing: "degrees",
    recline: "degrees",
    bootSwing: "degrees",
    sideDoorWidth: "m",
    sideDoorHeight: "m",
    sideStep: "m",
    cargoFloor: "m",
    loadLength: "m",
    bedLength: "m",
    bedWidth: "m",
    bedDepth: "m",
    bedFloor: "m",
    frontOverhang: "m",
    mass: "kg",
  };

  export const FLOOR: number = 0.3;

  export const ROCKER: number = 0.176;

  export const BELT: number = 0.745;

  export const WINDOW: number = 0.413;

  export const OVERHANG: number = 0.457;

  export const DOOR_AXLE: number = 0.5786;

  export const DOOR_LEAD: number = 0.3905;

  export const DOOR_SPAN: number = 1.155;

  export const PILLAR_SGRP: number = 0.262;

  export const REAR_DOOR: number = 2.059;

  export const REAR_SGRP: number = 0.203;

  export const HIP: number = 0.0975;

  export const HANDLE: Readonly<IHandle> = {
    drop: 0.08,
    aft: 0.12,
    length: 0.12,
  };

  export const OCCUPANT: number = 0.381;

  export const FOOT: number = 0.127;

  export const BALL: number = 0.203;

  export const WHEEL_AFT: number = 0.55;

  export const WHEEL_HEIGHT: number = 0.646;

  export const TAILGATE: number = 90;

  export const STEER_STEP: number = 1;

  export function pedalPlane(seatHeight: number): number {
    const z: number = seatHeight * 100;
    return 78.96 - 0.15 * z - 0.0173 * z * z;
  }

  export function seatAft(seatHeight: number): number {
    const z: number = seatHeight * 1000;
    return (793.7 + 0.903387 * z - 0.00225518 * z * z) / 1000;
  }

  export function ackermann(
    centre: number,
    wheelbase: number,
    side: number,
  ): number {
    const tangent: number = Math.tan(centre * AutoMovieArchetypeUnits.DEGREE);
    return (
      (Math.atan2(wheelbase * tangent, wheelbase - side * tangent) * 180) /
      Math.PI
    );
  }

  /** The `HANDLE`. */
  export interface IHandle {
    drop: number;
    aft: number;
    length: number;
  }
}

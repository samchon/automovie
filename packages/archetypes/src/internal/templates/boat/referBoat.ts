import { AutoMovieArchetypeUnits } from "../../../primitives/physics/AutoMovieArchetypeUnits";
import { BOAT_CANOE } from "./BOAT_CANOE";
import { BOAT_LAUNCH } from "./BOAT_LAUNCH";
import { BOAT_ROWBOAT } from "./BOAT_ROWBOAT";
import { BOAT_SIZES } from "./BOAT_SIZES";
import type { BoatDimension } from "./BoatDimension";
import type { IBoatForm } from "./IBoatForm";

const HULL_REF: Readonly<Partial<Record<BoatDimension, number>>> = {
  bottomBoard: BOAT_SIZES.bottom,
  plank: BOAT_SIZES.plank,
  post: BOAT_SIZES.post,
  rail: 0.04,
  floorWidth: BOAT_SIZES.floor.beam,
  floorLength: BOAT_SIZES.floor.length,
  floorBoard: BOAT_SIZES.floor.thickness,
  thwartDepth: 0.23,
  seatBoard: BOAT_SIZES.seat,
  ledge: BOAT_SIZES.ledge,
};

const TRANSOM_REF: Readonly<Partial<Record<BoatDimension, number>>> = {
  transomWidth: 0.6,
  transomBoard: BOAT_SIZES.transom,
};

const OAR_REF: Readonly<Partial<Record<BoatDimension, number>>> = {
  lock: 0.06,
  loom: 0.044,
  lockBar: 0.008,
  lockShank: 0.012,
  gripDiameter: 1.25 * AutoMovieArchetypeUnits.INCH,
  gripLength: 0.12,
  bladeThickness: 0.012,
  bladeClear: 0.1,
  oarSweep: 70,
};

const ROWING_REF: Readonly<Record<IBoatForm["rowing"], Readonly<Partial<Record<BoatDimension, number>>>>> = {
  sculls: { ...OAR_REF, lockStep: 0.05, forwardThwart: BOAT_ROWBOAT.forward, sternThwart: BOAT_ROWBOAT.stern },
  sweeps: { ...OAR_REF, lockStep: 0, lockAft: 0.3, bladeLength: 0.75, bladeWidth: 0.14, thwarts: BOAT_LAUNCH.thwarts, thwartRoom: BOAT_LAUNCH.room, thwartBelow: BOAT_LAUNCH.below },
  paddles: { bowSeatAhead: BOAT_CANOE.bow, sternSeatAstern: BOAT_CANOE.stern },
};

export function referBoat({ stern, rowing }: IBoatForm): Readonly<Partial<Record<BoatDimension, number>>> {
  return {
    ...HULL_REF,
    ...(stern === "transom" ? TRANSOM_REF : {}),
    ...ROWING_REF[rowing],
  };
}

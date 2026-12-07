import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeCannon } from "../../weapons/AutoMovieArchetypeCannon";

/** Each cannon dimension's unit. */
export const CANNON_UNITS: Readonly<
  Record<AutoMovieArchetypeCannon.Dimension, AutoMovieArchetypeDrawSession.Unit>
> = {
  length: "m",
  trunnionHeight: "m",
  wheelDiameter: "m",
  track: "m",
  muzzleVelocity: "m/s",
  recoil: "m",
  ball: "m",
  bore: "m",
  frontWheelDiameter: "m",
  bedLength: "m",
  bedWidth: "m",
  mass: "kg",
};

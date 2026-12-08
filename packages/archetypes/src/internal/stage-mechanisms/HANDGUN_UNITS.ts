import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeHandgun } from "../../weapons/AutoMovieArchetypeHandgun";

/** Each dimension's unit, which its band and any model's figure for it share. */
export const HANDGUN_UNITS: Readonly<
  Record<
    AutoMovieArchetypeHandgun.Dimension,
    AutoMovieArchetypeDrawSession.Unit
  >
> = {
  length: "m",
  height: "m",
  width: "m",
  sightRadius: "m",
  triggerReach: "m",
  triggerTravel: "m",
  gripDepth: "m",
  barrel: "m",
  muzzleVelocity: "m/s",
  lockTime: "s",
  ball: "m",
  mass: "kg",
};

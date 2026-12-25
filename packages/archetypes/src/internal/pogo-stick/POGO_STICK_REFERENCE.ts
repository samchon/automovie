import type { AutoMovieArchetypePogoStick } from "../../models/sport/equipment/AutoMovieArchetypePogoStick";

/** The sizes are estimates that an author can state over. */
export const POGO_STICK_REFERENCE: Readonly<
  Record<Exclude<AutoMovieArchetypePogoStick.Dimension, "boreDiameter" | "gripLength">, number>
> = {
  leg: 0.45,
  compression: 0.12,
  stemLength: 0.7,
  barrelDiameter: 0.05,
  shaftDiameter: 0.03,
  footHeight: 0.04,
  footDiameter: 0.055,
  handleWidth: 0.42,
  handleDiameter: 0.032,
  pedalLength: 0.13,
  pedalDepth: 0.08,
  pedalThickness: 0.02,
  mass: 3.5,
};

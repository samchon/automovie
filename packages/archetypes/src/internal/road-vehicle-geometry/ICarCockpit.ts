/**
 * The cockpit and cabin controls a car states beside its wheel and accelerator:
 * the brake, gear selector, parking brake, ignition, turn-signal stalk, horn,
 * mirrors, inside door latches and a belt per seat.
 */
export interface ICarCockpit {
  /** A `manual` gearbox adds the clutch pedal. */
  transmission: "automatic" | "manual";
}

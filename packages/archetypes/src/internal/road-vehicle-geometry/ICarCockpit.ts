/**
 * The cockpit and cabin controls a car states beside its wheel and accelerator:
 * the brake, gear selector, parking brake, ignition, turn-signal stalk, horn,
 * mirrors, inside door latches and what holds a belt per seat.
 */
export interface ICarCockpit {
  /** A `manual` gearbox adds the clutch pedal. */
  transmission: "automatic" | "manual";

  /**
   * How the engine starts: a key turned on the column, or a button pressed in
   * the key's place.
   *
   * @default "key"
   */
  start?: "key" | "button";

  /**
   * What sets the parking brake: a lever raised on the console, or a button
   * pressed there.
   *
   * @default "lever"
   */
  parkingBrake?: "lever" | "button";
}

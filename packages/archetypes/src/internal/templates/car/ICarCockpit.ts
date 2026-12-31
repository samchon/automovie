/** Optional cockpit and cabin control configuration. */
export interface ICarCockpit {
  readonly transmission: "automatic" | "manual";
  readonly start: "key" | "button";
  readonly parkingBrake: "lever" | "button";
}

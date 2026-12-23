import type { IAutoMovieServiceMedium } from "@automovie/interface";

/** Return the media of the bathhouse and of the circuits its tests try. */
export function serviceMedia(): IAutoMovieServiceMedium[] {
  const flow: string = "cubic-meter-per-second";
  return [
    { id: "cold-water", units: [flow], liquid: true },
    { id: "hot-water", units: [flow], liquid: true },
    { id: "waste-water", units: [flow], liquid: true },
    { id: "vent-air", units: [flow], liquid: false },
    { id: "electric-power", units: ["watt", "ampere"], liquid: false },
    { id: "supply-air", units: [flow], liquid: false },
    // Sprinkler water stands in its pipe until a fire.
    { id: "fire-water", units: [flow], liquid: false },
    { id: "data-signal", units: ["bit-per-second"], liquid: false },
    { id: "control-signal", units: ["dimensionless"], liquid: false },
    { id: "brine", units: [flow, "kilogram-per-second"], liquid: true },
  ];
}

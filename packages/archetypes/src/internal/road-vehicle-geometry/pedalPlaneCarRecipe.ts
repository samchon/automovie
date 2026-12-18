import { AutoMovieCoreModelCompiler } from "@automovie/core";

/** Estimate the pedal plane angle from driver seat height in metres. */
export function pedalPlaneCarRecipe(seatHeight: number): number {
  // SAE J1516 equation 2, stated for a seat height in centimetres.
  return AutoMovieCoreModelCompiler.derive(
    {
      terms: [
        { factor: 78.96 },
        { factor: -0.15, powers: { seatHeight: { power: 1, per: 0.01 } } },
        { factor: -0.0173, powers: { seatHeight: { power: 2, per: 0.01 } } },
      ],
    },
    { seatHeight },
  );
}

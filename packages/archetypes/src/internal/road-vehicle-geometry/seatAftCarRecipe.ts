import { AutoMovieCoreModelCompiler } from "@automovie/core";

/** Estimate the seat reference distance aft of the heel from seat height. */
export function seatAftCarRecipe(seatHeight: number): number {
  // SAE J1516's class A reference line, millimetres over millimetres, here
  // with its coefficients in metres.
  return AutoMovieCoreModelCompiler.derive(
    {
      terms: [
        { factor: 0.7937 },
        { factor: 0.000903387, powers: { seatHeight: { power: 1, per: 0.001 } } },
        {
          factor: -0.00000225518,
          powers: { seatHeight: { power: 2, per: 0.001 } },
        },
      ],
    },
    { seatHeight },
  );
}

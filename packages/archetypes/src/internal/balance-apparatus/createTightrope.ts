import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import type { AutoMovieArchetypeTightrope } from "../../models/gym/AutoMovieArchetypeTightrope";
import { TIGHTROPE_UNITS } from "./TIGHTROPE_UNITS";
import { declareTightrope } from "./declareTightrope";

/** Declare a tightrope or slackline between two posts; its wire does not sag. */
export function createTightrope(
  params: AutoMovieArchetypeTightrope.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeTightrope.Affordance,
  AutoMovieArchetypeTightrope.Dimension
> {
  const { id, location, ...fixed } = params;
  return declareTightrope({
    family: "tightrope",
    units: TIGHTROPE_UNITS,
    seed,
    fixed,
    limits: {
      height: { required: true, minimum: 0, maximum: null, open: "minimum", unit: "m", source: "Measured height of the installed apparatus." },
      span: { required: true, minimum: 0, maximum: null, open: "minimum", unit: "m", source: "Measured span of the installed apparatus." },
      diameter: { required: true, minimum: 0, maximum: null, open: "minimum", unit: "m", source: "Measured diameter of the installed apparatus." },
      mass: { required: true, minimum: 0, maximum: null, open: "minimum", unit: "kg", source: "Measured mass of the installed apparatus." },
      postRadius: { required: true, minimum: 0, maximum: null, open: "minimum", unit: "m", source: "Measured postRadius of the installed apparatus." },
      overhang: { required: true, minimum: 0, maximum: null, open: "minimum", unit: "m", source: "Measured overhang of the installed apparatus." },
    },
    // @todo Waits for geometry's relation between parts: the wire stays above what
    // carries the model and below both post tops. It replaces these inequalities.
    constraints: [
      { terms: { height: 2, diameter: -1 }, minimum: 0, reason: "The full wire clears the floor." },
      { terms: { overhang: 2, diameter: -1 }, minimum: 0, reason: "The wire lies below both post tops." },
    ],
  }, { id, location });
}

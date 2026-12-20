import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import type { AutoMovieArchetypePullUpBar } from "../../models/gym/AutoMovieArchetypePullUpBar";
import { PULL_UP_BAR_BANDS } from "./PULL_UP_BAR_BANDS";
import { PULL_UP_BAR_UNITS } from "./PULL_UP_BAR_UNITS";
import { declarePullUpBar } from "./declarePullUpBar";

/** Declare a gym's pull-up bar or gymnastics' horizontal bar. */
export function createPullUpBarArchetype(
  params: AutoMovieArchetypePullUpBar.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypePullUpBar.Affordance,
  AutoMovieArchetypePullUpBar.Dimension
> {
  return declarePullUpBar({
    family: "pullUpBar",
    units: PULL_UP_BAR_UNITS,
    seed,
    fixed: {
      height: params.height, length: params.length, diameter: params.diameter,
      upright: params.upright, mass: params.mass,
    },
    limits: {
      upright: { required: true, minimum: 0, maximum: null, open: "minimum", unit: "m", source: "Measured post radius." },
      mass: { required: true, minimum: 0, maximum: null, open: "minimum", unit: "kg", source: "Weighed assembly." },
      ...(params.kind === "gym" ? {
        height: { required: true, minimum: 0, maximum: null, open: "minimum", unit: "m", source: "Installed axis height." },
        length: { required: true, minimum: 0, maximum: null, open: "minimum", unit: "m", source: "Clear span between posts." },
        diameter: { required: true, minimum: 0, maximum: null, open: "minimum", unit: "m", source: "Measured shaft diameter." },
      } as const : {}),
    },
    constraints: [{
      terms: { diameter: 1, upright: -2 }, maximum: 0,
      reason: "Each post must carry the full width of the bar end.",
    }],
    choices: {
      kind: {
        value: params.kind,
        options: {
          gym: { bands: PULL_UP_BAR_BANDS.gym },
          horizontalBar: { bands: PULL_UP_BAR_BANDS.horizontalBar },
        },
      },
    },
  }, params);
}

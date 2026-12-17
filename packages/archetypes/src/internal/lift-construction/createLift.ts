import { AutoMovieCoreBuiltEnvironmentWorkflow } from "@automovie/core";
import type {
  IAutoMovieEnvironmentItem,
  IAutoMovieEnvironmentModule,
} from "@automovie/interface";

import type { AutoMovieArchetypeElevator } from "../../architecture/building/AutoMovieArchetypeElevator";
import type { AutoMovieArchetypeEnvironment } from "../../environments/AutoMovieArchetypeEnvironment";
import { drawElevator } from "../passenger-conveyance/drawElevator";
import { buildLiftEnvironment } from "./buildLiftEnvironment";
import { drawLift } from "./drawLift";
import { liftStopHeights } from "./liftStopHeights";

/**
 * A lift's cab, door panels, shaft and landings as one placeable module. Local
 * +Y is up and +Z points out of the cab.
 */
export function createLift(
  input: AutoMovieArchetypeEnvironment.ILiftProps,
): IAutoMovieEnvironmentItem["use"] {
  const { car: choices = {}, gap, landingDepth, rest, stops: named } =
    structuredClone(input);
  return (
    context: IAutoMovieEnvironmentModule.IContext,
  ): IAutoMovieEnvironmentModule.IResult => {
    const drawn = drawElevator(choices, context.seed);
    if (!drawn.success) return drawn;
    const car = drawn.value.values as Readonly<
      Record<AutoMovieArchetypeElevator.Dimension, number>
    >;
    const stops = liftStopHeights(context, named);
    if (!stops.success) return stops;
    const { warnings } = stops;
    const dimensions = drawLift(gap, landingDepth, stops.value, car.doorHeight);
    if (!dimensions.success) return { ...dimensions, warnings };
    const built = buildLiftEnvironment({
      context,
      dimensions: dimensions.value,
      car,
      stops: stops.value,
      gap,
      landingDepth,
      rest,
    });
    if (!built.success) return { ...built, warnings };
    const { environment, anchors, props } = built.value;
    const lowered =
      AutoMovieCoreBuiltEnvironmentWorkflow.lowerBuiltEnvironment(environment);
    const found = [...(warnings ?? []), ...(lowered.warnings ?? [])];
    return lowered.success
      ? {
          success: true,
          value: { ...lowered.value, anchors, props },
          warnings: found,
        }
      : { ...lowered, warnings: found };
  };
}

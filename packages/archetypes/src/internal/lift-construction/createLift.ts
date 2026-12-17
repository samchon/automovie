import { AutoMovieCoreBuiltEnvironmentWorkflow } from "@automovie/core";
import type {
  IAutoMovieArchetypeError,
  IAutoMovieEnvironmentContribution,
  IAutoMovieEnvironmentItem,
  IAutoMovieEnvironmentModule,
  IAutoMovieError,
} from "@automovie/interface";

import type { AutoMovieArchetypeEnvironment } from "../../environments/AutoMovieArchetypeEnvironment";
import { createElevatorArchetype } from "../passenger-conveyance/createElevatorArchetype";
import { refuseArchetypeOperation } from "../seeded-parameters/refuseArchetypeOperation";
import type { IBuildLiftEnvironmentResult } from "./IBuildLiftEnvironmentResult";
import { buildLiftEnvironment } from "./buildLiftEnvironment";
import { liftStopHeights } from "./liftStopHeights";

/**
 * A lift's cab, door panels, shaft and landings as one placeable module. Local
 * +Y is up and +Z points out of the cab.
 */
export function createLift(
  input: AutoMovieArchetypeEnvironment.ILiftProps,
): IAutoMovieEnvironmentItem["use"] {
  const props: AutoMovieArchetypeEnvironment.ILiftProps =
    structuredClone(input);
  return (
    context: IAutoMovieEnvironmentModule.IContext,
  ): IAutoMovieEnvironmentModule.IResult => {
    const errors: IAutoMovieArchetypeError[] = [];
    if (props.gap <= 0)
      errors.push(...refuseArchetypeOperation({
        archetype: "lift", kind: "parameter", axis: "gap", value: props.gap,
        reason: "Lift gap must be a positive number of metres.",
        fix: "Provide a positive gap in metres.",
      }).errors);
    if (props.landingDepth <= 0)
      errors.push(...refuseArchetypeOperation({
        archetype: "lift", kind: "parameter", axis: "landingDepth", value: props.landingDepth,
        reason: "Lift landing depth must be a positive number of metres.",
        fix: "Provide a positive landing depth in metres.",
      }).errors);
    if (!Object.hasOwn(props.stops, props.rest.stop))
      errors.push(...refuseArchetypeOperation({
        archetype: "lift", kind: "parameter", axis: "rest.stop", value: props.rest.stop,
        reason: `The lift rests at an unknown stop: ${props.rest.stop}.`,
        fix: "Choose a declared stop.",
      }).errors);
    if (errors.length !== 0) return { success: false, value: null, errors };
    const car: ReturnType<typeof createElevatorArchetype> =
      createElevatorArchetype(props.car, context.seed);
    if (!car.success) return car;
    const stops: ReturnType<typeof liftStopHeights> = liftStopHeights(
      context,
      props.stops,
      car.value.affordance("entrance").height!,
    );
    if (!stops.success)
      return { ...stops, warnings: [...(car.warnings ?? []), ...(stops.warnings ?? [])] };
    const built: ReturnType<typeof buildLiftEnvironment> = buildLiftEnvironment({
      context,
      car: car.value,
      stops: stops.value,
      gap: props.gap,
      landingDepth: props.landingDepth,
      rest: props.rest,
    });
    const warnings: IAutoMovieError[] = [
      ...(car.warnings ?? []),
      ...(stops.warnings ?? []),
      ...(built.warnings ?? []),
    ];
    if (!built.success) return { ...built, warnings };
    const assembly: IBuildLiftEnvironmentResult = built.value;
    const lowered: ReturnType<typeof AutoMovieCoreBuiltEnvironmentWorkflow.lowerBuiltEnvironment> =
      AutoMovieCoreBuiltEnvironmentWorkflow.lowerBuiltEnvironment(
        assembly.environment,
      );
    warnings.push(...(lowered.warnings ?? []));
    if (!lowered.success) return { ...lowered, warnings };
    const value: IAutoMovieEnvironmentContribution = {
      ...lowered.value,
      anchors: assembly.anchors,
      props: assembly.props,
    };
    return { success: true, value, warnings };
  };
}

import { AutoMovieEngineBuiltEnvironmentWorkflow } from "@automovie/engine";
import type {
  IAutoMovieEnvironmentContribution,
  IAutoMovieEnvironmentModule,
} from "@automovie/interface";

import type { AutoMovieArchetypeEnvironment } from "../../environments/AutoMovieArchetypeEnvironment";
import { createElevatorArchetype } from "../passenger-conveyance/createElevatorArchetype";
import type { IBuildLiftEnvironmentResult } from "./IBuildLiftEnvironmentResult";
import type { ILiftInterval } from "./ILiftInterval";
import type { ILiftStopHeightsStop } from "./ILiftStopHeightsStop";
import { buildLiftEnvironment } from "./buildLiftEnvironment";
import { liftObjectMotion } from "./liftObjectMotion";
import { liftStopHeights } from "./liftStopHeights";
import { prepareLiftSchedule } from "./prepareLiftSchedule";

/**
 * Define a lift whose cab, door panels and stopped landings can be staged
 * together by `createEnvironment`. Local +Y is up and +Z points out of the cab.
 * The module exports `<stop>` at the sill, `<stop>/approach` at the landing's
 * outer edge and `<stop>/call` on the fixed button. The cab and landing are
 * ordinary props with `floor` and aperture-width `sill` affordances. Their
 * existing motion-transfer inputs come from `transfer` for a checked open
 * interval.
 *
 * @param input Lift geometry, named stops and timeline in shot-local seconds.
 * @returns A reusable environment definition and its boarding query.
 * @throws {Error} If the timeline is invalid, or on placement if the stops or
 *   shaft are not aligned.
 */
export function createLift(
  input: AutoMovieArchetypeEnvironment.ILiftProps,
): AutoMovieArchetypeEnvironment.ILiftDefinition {
  const props: AutoMovieArchetypeEnvironment.ILiftProps =
    structuredClone(input);
  if (props.gap <= 0)
    throw new Error("Lift gap must be a positive number of metres.");
  if (props.landingDepth <= 0)
    throw new Error("Lift landing depth must be a positive number of metres.");
  const windows: Map<string, ILiftInterval[]> = prepareLiftSchedule(props);
  const use = (
    context: IAutoMovieEnvironmentModule.IContext,
  ): IAutoMovieEnvironmentModule.IResult => {
    const admitted = createElevatorArchetype(props.car, context.seed);
    if (!admitted.success) return admitted;
    const car = admitted.value;
    const placed = liftStopHeights(
      context,
      props.stops,
      car.affordance("entrance").height!,
    );
    if (!placed.success) return { ...placed, warnings: [...(admitted.warnings ?? []), ...(placed.warnings ?? [])] };
    const stops: ILiftStopHeightsStop[] = placed.value;
    const built = buildLiftEnvironment({
      context,
      car,
      stops,
      gap: props.gap,
      landingDepth: props.landingDepth,
      first: props.schedule[0]!,
    });
    const warnings = [...(admitted.warnings ?? []), ...(placed.warnings ?? []), ...(built.warnings ?? [])];
    if (!built.success) return { ...built, warnings };
    const assembly: IBuildLiftEnvironmentResult = built.value;
    const lowered =
      AutoMovieEngineBuiltEnvironmentWorkflow.lowerBuiltEnvironment(
        assembly.environment,
      );
    const findings = [...warnings, ...(lowered.warnings ?? [])];
    if (!lowered.success) return { ...lowered, warnings: findings };
    const value: IAutoMovieEnvironmentContribution = {
      ...lowered.value,
      anchors: assembly.anchors,
      props: assembly.props,
      objectMotions: [
        liftObjectMotion(
          assembly.environment,
          car,
          stops,
          props.schedule,
          props.gap,
        ),
      ],
    };
    return { success: true, value, warnings: findings };
  };
  function transfer(
    crossing: AutoMovieArchetypeEnvironment.ILiftCrossing,
  ): AutoMovieArchetypeEnvironment.ILiftTransfer {
    const { id, stop, direction, start, duration: seconds, lead, landing } = crossing;
    if (!Object.hasOwn(props.stops, stop))
      throw new Error(`Lift ${id} has no stop named ${stop}.`);
    if (id.trim() !== id || id.length === 0)
      throw new Error("A transfer must name the lift's scoped instance id.");
    if (
      seconds <= 0 ||
      !windows
        .get(stop)
        ?.some(
          (interval: ILiftInterval): boolean =>
            interval.from <= start && start + seconds <= interval.to,
        )
    )
      throw new Error(
        `Lift ${id} stop ${stop} is not fully open and docked throughout the transfer.`,
      );
    const cab: AutoMovieArchetypeEnvironment.ILiftSurface = {
      prop: `${id}/cab`,
      surface: "sill",
    };
    const pad: AutoMovieArchetypeEnvironment.ILiftSurface = {
      prop: `${id}/stops/${stop}/landing`,
      surface: "sill",
    };
    return {
      from: direction === "board" ? pad : cab,
      to: direction === "board" ? cab : pad,
      lead,
      duration: seconds,
      ...(landing === undefined ? {} : { landing }),
    };
  }
  return Object.assign(use, { transfer });
}

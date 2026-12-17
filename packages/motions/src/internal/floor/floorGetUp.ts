import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanGetUp,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedCuts,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieMotionHumanBase } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanPhases } from "../../primitives/human/authoring/timing/AutoMovieMotionHumanPhases";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
import type { IRiseStage as IRiseStageInternal } from "./IRiseStage";
import { RISE_ROUTES } from "./RISE_ROUTES";
import { compileFloorGetUp } from "./compileFloorGetUp";

/**
 * Rise from the floor to standing.
 */
export function floorGetUp(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanGetUp.IParams>,
): IAutoMovieResult<IAutoMovieMotionHumanPrepared, IAutoMovieMotionError, IAutoMovieMotionHumanPrepared | null> {
  const admitted = AutoMovieMotionHumanBase.floorRiseEntry(context);
  if (!admitted.success) return admitted;
  const entry: typeof admitted.value = admitted.value;
  const supine: boolean = entry === "supine";
  const pattern: IAutoMovieMotionHumanGetUp.Pattern = entry === "seated"
    ? "symmetric"
    : supine
      ? (context.params.pattern ?? "symmetric")
      : "rotation";
  const whole: readonly IRiseStageInternal[] = RISE_ROUTES[pattern];
  // The floor-seated actor plants both feet in the first loaded stance before
  // lifting the seat. The entered leg placement can be long, crossed or folded.
  const route: readonly IRiseStageInternal[] =
    entry === "low"
      ? whole.slice(3)
      : entry === "prone"
        ? whole.slice(1)
        : whole;
  const timing: IAutoMovieResult<IAutoMovieMotionHumanPhases<string>, IAutoMovieMotionError, null> = AutoMovieMotionHumanPhases.sequenceResult(context, {
      ...(context.params.manner === undefined
        ? {}
        : { manner: context.params.manner }),
      phases: [
        { name: "rising", length: route[0]!.length, event: false },
        ...route.slice(1).map(
          (
            stage: IRiseStageInternal,
            index: number,
          ): IAutoMovieMotionHumanPhases.IPhase<string> => ({
            name: route[index]!.event,
            length: stage.length,
          }),
        ),
        { name: route.at(-1)!.event, length: 0 },
      ],
    });
  if (!timing.success) return withContactWarnings(timing, admitted);
  return withContactWarnings(
    compileFloorGetUp(context, {
      phases: timing.value,
      start: "rising",
      route: route.map(
        (
          { stage, event }: IRiseStageInternal,
        ): IAutoMovieMotionHumanBase.IRiseStage<string> => ({
          stage,
          time: event,
        }),
      ),
      ...(context.params.lead === undefined ? {} : { lead: context.params.lead }),
    }, {
      get interrupts(): IAutoMovieMotionHumanPreparedCuts {
        return {
          any: [
            {
              window: { start: "standing", end: 1 },
              kind: "inertialize",
              entry: 0,
            },
          ],
        };
      },
    }),
    admitted,
    timing,
  );
}

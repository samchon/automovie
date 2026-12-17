import { AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanHammerTurn,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieResult,
} from "@automovie/interface";

import { baseSupport } from "../../base/baseSupport";
import { prepareHumanSupportedAction } from "../../base/prepareHumanSupportedAction";
import { prepareCustodyCarry } from "../../custody/prepareCustodyCarry";
import { planHammerTurnHeld } from "../../field-athletics/planHammerTurnHeld";
import { gripOn } from "../../grip/gripOn";
import { admitHumanNumericRange } from "../../human-refusal-diagnostics/admitHumanNumericRange";
import { extendHumanAuthoringContext } from "../../part-composition/extendHumanAuthoringContext";
import { prepareHumanAuthoringResult } from "../../part-composition/prepareHumanAuthoringResult";
import { withContactWarnings } from "../../partner-contact/withContactWarnings";
import { prepareCheckedRelease } from "../../throwing/prepareCheckedRelease";

/** Plan the grip only over an admitted stance and the launch only over a completed grip. */
export function compileHammerHeldTurn(
  context: IAutoMovieMotionHumanActionContext,
  phases: IAutoMovieMotionHumanPhases<string>,
  support: IAutoMovieMotionHumanBase.ISupport<string>,
  implement: IAutoMovieMotionHumanHammerTurn.IImplement,
  release: boolean,
  decisive: string,
): ReturnType<typeof prepareHumanSupportedAction> {
  return prepareHumanSupportedAction(
    context,
    phases,
    baseSupport(context, support),
    (
      base: IAutoMovieMotionHumanPreparedPart,
    ): ReturnType<typeof prepareHumanAuthoringResult> =>
      prepareHumanAuthoringResult(context, {
        phases,
        base,
        decisive,
        family: "hammerTurn",
        parts: place(extendHumanAuthoringContext(context, [base])),
      }),
  );

  function place(
    stance: IAutoMovieMotionHumanActionContext,
  ): IAutoMovieMotionHumanAuthoring.IPartOutcome[] {
    const held: ReturnType<typeof planHammerTurnHeld> =
      planHammerTurnHeld(stance, phases, implement, release);
    if (!held.success) return [held];
    const { lead, grip, launch }: typeof held.value = held.value;
    const second: ReturnType<typeof gripOn> = withContactWarnings(
      gripOn(stance, grip),
      held,
    );
    if (!second.success) return [second];
    if (launch === undefined)
      return [second, prepareCustodyCarry(stance, {
        phases, prop: implement.prop, sides: [lead], start: "start", end: "end",
      })];
    const { phases: _phases, ...props }: typeof launch = launch;
    return [second, ...prepareCheckedRelease(
      stance,
      phases,
      extendHumanAuthoringContext(stance, [second.value]),
      { type: "custodyLaunch", props },
      (
        thrown: IAutoMovieMotionHumanPreparedPart,
      ): IAutoMovieResult.IFailure<null, IAutoMovieMotionError> | undefined => {
        const admitted: ReturnType<typeof admitHumanNumericRange> = admitHumanNumericRange(
          "release.speed", AutoMovieCoreVector3.length(thrown.launches[0]!.velocity),
          { kind: "range", minimum: 0, maximum: null, open: "minimum", unit: "m/s" },
        );
        return admitted.success ? undefined : admitted;
      },
      { type: "handShape", props: { side: lead, shape: "flat", start: "release" } },
    )];
  }
}

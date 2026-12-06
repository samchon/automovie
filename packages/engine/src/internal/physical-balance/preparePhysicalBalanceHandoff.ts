import type { IAutoMoviePhysicalRecoveryState, IAutoMovieStepPlanner, IAutoMovieVector3 } from "@automovie/interface";
import type { AutoMovieEnginePhysicalBalance } from "../../physics/AutoMovieEnginePhysicalBalance";
import { physicalRecoverySwing } from "../physical-recovery-steps/physicalRecoverySwing";
import { resolvePhysicalRecoveryStep } from "../physical-recovery-steps/resolvePhysicalRecoveryStep";

export function preparePhysicalBalanceHandoff(
  trace: AutoMovieEnginePhysicalBalance.IHandoffInput["trace"],
): (
  input: Omit<AutoMovieEnginePhysicalBalance.IHandoffInput, "trace">,
) => IAutoMoviePhysicalRecoveryState {
  /*
   * The balance controller's handoff phase (`advancePhysicalBalance`): authored
   * motion taking endpoints back. A step under way on an endpoint the authored
   * motion now owns cancels every step under way, counted neither as a landing
   * nor as a fall; an endpoint's retained landing offset is handed back to the
   * authored motion and the handoff recorded.
   * @param trace The trace to record into, if any.
   * @returns The reader of the state after the handoff, a new one, or the input
   * itself when nothing is handed back; the input is never written.
   */
  return (
    input: Omit<AutoMovieEnginePhysicalBalance.IHandoffInput, "trace">,
  ): IAutoMoviePhysicalRecoveryState => {
    let state: IAutoMoviePhysicalRecoveryState = input.state;
    const owned: IAutoMovieStepPlanner.IStep[] = physicalRecoverySwing(
      state,
    );
    if (
    owned.some(
      (step: IAutoMovieStepPlanner.IStep): boolean =>
        input.unavailable?.includes(step.bone) ?? false,
    )
  ) {
    // Authored motion now owns this endpoint. A recovery request cannot keep
    // replacing an authored limb action or scheduled swing, nor count its
    // cancellation as a fall; every step under way is withdrawn.
      const next: IAutoMoviePhysicalRecoveryState = {
      ...state,
      steps: owned.reduce(
        (
          steps: IAutoMoviePhysicalRecoveryState["steps"],
          step: IAutoMovieStepPlanner.IStep,
        ): IAutoMoviePhysicalRecoveryState["steps"] =>
          resolvePhysicalRecoveryStep(steps, step.bone, {
            time: input.time,
            status: "cancelled",
          }),
        state.steps,
      ),
      swing: undefined,
      outsideSince: undefined,
      failedLanding: undefined,
      revision: (state.revision ?? 0) + 1,
    };
      delete next.swings;
      state = next;
      trace?.push({
        kind: "cancelled",
        seconds: input.time,
        bones: owned.map(
          (step: IAutoMovieStepPlanner.IStep): string => step.bone,
        ),
      });
    }
    for (const bone of input.unavailable ?? [])
    if (Object.hasOwn(state.offsets, bone)) {
      const offsets: Record<string, IAutoMovieVector3> = Object.assign(
        Object.create(null),
        state.offsets,
      );
      delete offsets[bone];
      state = {
        ...state,
        offsets,
        handoffs: [...(state.handoffs ?? []), { bone, time: input.time }],
        revision: (state.revision ?? 0) + 1,
      };
    }
    return state;
  };
}

import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBalance,
  IAutoMovieMotionHumanBinding,
  IAutoMovieMotionHumanCrouch,
  IAutoMovieMotionHumanPartBearingBear,
  IAutoMovieMotionHumanPartTrunkCrouch,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieMotionHumanPhases } from "../../primitives/human/authoring/timing/AutoMovieMotionHumanPhases";
import { admitHumanNumericRange } from "../human-refusal-diagnostics/admitHumanNumericRange";
import { fromClock as humanPhysicsFromClock } from "../law/human-physics/fromClock";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
import { CROUCH_BALANCE } from "./CROUCH_BALANCE";
import { CROUCH_DESCENT } from "./CROUCH_DESCENT";
import { CROUCH_INCLINE } from "./CROUCH_INCLINE";
import { CROUCH_KNEE } from "./CROUCH_KNEE";
import { prepareCrouchHold } from "./prepareCrouchHold";

/**
 * Crouch or squat in place: the hips sink over the planted feet to the knee
 * flexion the depth names, the trunk inclines over the feet, the palms bear
 * on the thighs above the knees, the body holds, then stands again.
 */
export function everydayCrouch(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanCrouch.IParams>,
): IAutoMovieResult<IAutoMovieMotionHumanPrepared, IAutoMovieMotionError, IAutoMovieMotionHumanPrepared | null> {
  const depth: IAutoMovieMotionHumanCrouch.Depth =
    context.params.depth ?? "partial";
  const hold: ReturnType<typeof admitHumanNumericRange> = admitHumanNumericRange(
    "hold",
    context.params.hold ?? 1,
    {
      kind: "range",
      minimum: 0,
      maximum: null,
      unit: "s",
    },
  );
  if (!hold.success) return hold;
  const down: IAutoMovieMotionHumanPhases.Length = {
    type: "scaled",
    duration: CROUCH_DESCENT[depth],
    by: "hipHeight",
    reference: 0.53 * 1.753,
  };
  const clock: ReturnType<typeof AutoMovieMotionHumanPhases.sequenceResult<"descend" | "lowest" | "ascend">> =
    AutoMovieMotionHumanPhases.sequenceResult(context, {
      ...(context.params.manner === undefined
        ? {}
        : { manner: context.params.manner }),
      phases: [
        { name: "descend", length: down },
        {
          name: "lowest",
          length: hold.value,
          still: true,
        },
        { name: "ascend", length: down },
      ],
    });
  if (!clock.success) return clock;
  const phases: typeof clock.value = clock.value;
  // The window, with its notices, is fitted once after the stance is admitted
  // and before the crouch reads its heels. An inactive window is null, so a
  // flag, not the value, records the fit.
  let fitted: boolean = false;
  let balanceWindow: IAutoMovieMotionHumanBalance.Window = null;
  function readWindow(): IAutoMovieMotionHumanBalance.Window {
    if (!fitted) {
      fitted = true;
      balanceWindow = humanPhysicsFromClock(
        context.params,
        { balance: CROUCH_BALANCE },
        context.offset,
        phases,
        context.time,
        context.notice,
      );
    }
    return balanceWindow;
  }
  const binding: IAutoMovieMotionHumanBinding<"descend" | "lowest" | "ascend"> = {
    clocks: [phases],
    operands: [
      { type: "stand", props: {} },
      {
        type: "trunkCrouch",
        get props(): IAutoMovieMotionHumanPartTrunkCrouch<"descend" | "lowest" | "ascend" | "start" | "end">["props"] {
          readWindow();
          return {
            start: "descend",
            end: "end",
            rise: AutoMovieMotionHumanPhases.span(phases, "descend", "lowest"),
            fall: AutoMovieMotionHumanPhases.span(phases, "ascend", "end"),
            depth: {
              type: "knee",
              degrees: CROUCH_KNEE[depth],
              heels: context.params.heels ?? (depth === "full" ? "up" : "flat"),
            },
            pitch: CROUCH_INCLINE[depth],
          };
        },
      },
      {
        type: "balanceKeep",
        get props(): IAutoMovieMotionHumanBalance.IKeepWindow {
          return { window: readWindow() };
        },
      },
      ...(["left", "right"] as const).map(
        (
          side: "left" | "right",
        ): IAutoMovieMotionHumanPartBearingBear<"descend" | "lowest" | "ascend" | "start" | "end"> => ({
          type: "bearingBear",
          props: {
            effector: { type: "hand", side, surface: "palm" },
            target: { type: "place", name: "aboveKnee", side },
            start: "lowest",
            end: "ascend",
          },
        }),
      ),
    ],
    // Only a planner which received the option declares its window, read
    // at assembly as the declared result was.
    get balanceWindow(): IAutoMovieMotionHumanBalance.Window | undefined {
      return context.params.balance === undefined ? undefined : readWindow();
    },
  };
  return withContactWarnings(prepareCrouchHold(context, binding), clock);
}

import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBalance,
  IAutoMovieMotionHumanCrouch,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieResult,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBalance } from "../../authoring/AutoMovieMotionHumanBalance";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanBearing } from "../../authoring/AutoMovieMotionHumanBearing";
import { AutoMovieMotionHumanCut } from "../../authoring/AutoMovieMotionHumanCut";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanTrunk } from "../../authoring/AutoMovieMotionHumanTrunk";
import { declared as humanPhysicsDeclared } from "../law/human-physics/declared";
import { fromClock as humanPhysicsFromClock } from "../law/human-physics/fromClock";
import { CROUCH_DESCENT } from "./CROUCH_DESCENT";
import { CROUCH_INCLINE } from "./CROUCH_INCLINE";
import { CROUCH_KNEE } from "./CROUCH_KNEE";
import { admitHumanNumericRange } from "../human-refusal-diagnostics/admitHumanNumericRange";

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
  const hold = admitHumanNumericRange("hold", context.params.hold ?? 1, {
    kind: "range", minimum: 0, maximum: null, unit: "s",
  });
  if (!hold.success) return hold;
  const down: IAutoMovieMotionHumanPhases.Length = {
    type: "scaled",
    duration: CROUCH_DESCENT[depth],
    by: "hipHeight",
    reference: 0.53 * 1.753,
  };
  const phases: IAutoMovieMotionHumanPhases<
    "start" | "descend" | "lowest" | "ascend" | "end"
  > = AutoMovieMotionHumanPhases.sequence(context, {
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
  const base: IAutoMovieMotionHumanPreparedPart =
    AutoMovieMotionHumanBase.stand(context, { phases });
  const balance: IAutoMovieMotionHumanBalance = {
    by: "trunk",
    from: { event: "lowest" },
    to: { event: "ascend" },
  };
  const balanceWindow: IAutoMovieMotionHumanBalance.Window =
    humanPhysicsFromClock(
      context.params,
      { balance },
      context.offset,
      phases,
      context.time,
      context.notice,
    );
  const crouched: IAutoMovieMotionHumanPreparedPart =
    AutoMovieMotionHumanTrunk.crouch(context, {
      phases,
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
    });
  const stance: IAutoMovieMotionHumanPreparedPart[] = [crouched];
  if (balanceWindow !== null)
    stance.push(
      AutoMovieMotionHumanBalance.keep(
        AutoMovieMotionHumanAuthoring.over(context, [base, crouched]),
        { window: balanceWindow },
      ),
    );
  const lowered: IAutoMovieMotionHumanActionContext =
    AutoMovieMotionHumanAuthoring.over(context, [base, ...stance]);
  const palms = (["left", "right"] as const).map((side) =>
    AutoMovieMotionHumanBearing.bear(lowered, {
      phases,
      effector: { type: "hand", side, surface: "palm" },
      target: { type: "place", name: "aboveKnee", side },
      start: "lowest",
      end: "ascend",
    }),
  );
  const errors = palms.flatMap((palm) => palm.success ? [] : palm.errors);
  const prepared = AutoMovieMotionHumanAuthoring.prepare(context, {
    // A crouch stands up at any time, and kneels or handles a low thing
    // from its lowest pose.
    interrupts: {
      stand: [
        {
          window: { start: 0, end: 1 },
          kind: "inertialize",
          entry: 0,
          blend: AutoMovieMotionHumanCut.blend("deliberate"),
        },
      ],
      crouch: [
        {
          window: { start: "ascend", end: 1 },
          kind: "inertialize",
          entry: 0,
        },
      ],
      kneel: [
        {
          window: { start: "lowest", end: "ascend" },
          kind: "inertialize",
          entry: 0,
          blend: AutoMovieMotionHumanCut.blend("deliberate"),
        },
      ],
      pickUp: [
        {
          window: { start: "lowest", end: "ascend" },
          kind: "inertialize",
          entry: 0,
          blend: AutoMovieMotionHumanCut.blend("deliberate"),
        },
      ],
      putDown: [
        {
          window: { start: "lowest", end: "ascend" },
          kind: "inertialize",
          entry: 0,
          blend: AutoMovieMotionHumanCut.blend("deliberate"),
        },
      ],
    },
    // The feet carry the body, leaving the resting arms and head to
    // overlays.
    yields: ["head", "leftHand", "rightHand", "leftArm", "rightArm"],
    // The trunk's inclination peaks near the deepest posture (Kasahara et
    // al. 2024), so a balance turns the trunk while the low pose holds.
    balance,
    ...humanPhysicsDeclared(context.params, balanceWindow),
    phases,
    base,
    decisive: "lowest",
    parts: [...stance, ...palms.flatMap((palm) => palm.success ? [palm.value] : [])],
  });
  return errors.length === 0
    ? { success: true, value: prepared }
    : { success: false, value: prepared, errors };
}

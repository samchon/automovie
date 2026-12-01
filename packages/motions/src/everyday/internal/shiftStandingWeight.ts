import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanShiftStandingWeight,
  IAutoMovieMotionHumanVariation,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBalance } from "../../authoring/AutoMovieMotionHumanBalance";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanTrunk } from "../../authoring/AutoMovieMotionHumanTrunk";
import { AutoMovieMotionHumanRoot } from "../../compose/internal/AutoMovieMotionHumanRoot";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/*
 * An intentional lateral weight shift with both feet planted: the hips travel
 * `by` metres toward the performer's left (negative, the right) with the trunk
 * upright (`AutoMovieMotionHumanTrunk.lean` with a shift alone), hold, and
 * return when a return time is given. The transfer, the hold and the return
 * are authored independently.
 *
 * A force-plate study of prolonged standing observed spontaneous lateral
 * shifts with both feet on the ground (https://stacks.cdc.gov/view/cdc/224979);
 * centre-of-pressure shifts (https://pubmed.ncbi.nlm.nih.gov/9924098/) reflect
 * the force distribution. A shift that would carry the centre of mass off the
 * feet (`AutoMovieMotionHumanBalance.measure` on the fully shifted posture) is
 * refused. With no duration the transfer takes the performer's draw of
 * `TRANSFER`, about 0.8 s (provisional). The law stages the kinematics and
 * leaves each foot's load unstated.
 *
 * Events: `shifted` when the hips arrive, and on a return `release` when they
 * leave and `returned` at the end.
 */
export const shiftStandingWeight: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanShiftStandingWeight> =
  AutoMovieMotionHumanAuthoring.law({
    name: "shiftStandingWeight",
    interrupts: {
      any: [
        { window: { start: "shifted", end: 1 }, kind: "inertialize", entry: 0 },
      ],
    },
    // The planted legs carry the shift, leaving the arms, hands and head to
    // overlays.
    yields: ["head", "leftHand", "rightHand", "leftArm", "rightArm", "trunkTurn"],
    plan: act,
  });

/*
 * The transfer's seconds when none is given, varied by the performer's draw.
 */
const TRANSFER: IAutoMovieMotionHumanVariation.IRange = {
  key: "shiftStandingWeight.transfer",
  novice: 0.8,
  elite: 0.8,
  unit: "s",
  axis: "timing",
  scatter: [0.15, 0.1],
  source: {
    type: "provisional",
    missing:
      "the duration of a deliberate lateral weight transfer in quiet standing, from force-plate studies",
  },
};

/*
 * The shift's act: the transfer, the hold and the optional return over a
 * stand, the hips carried by the trunk owner's upright travel.
 * Parameter context: The authored distance and timing.
 * Returns: The act.
 * When a time or the distance is out of range, the entry is not standing, or
 * the shifted centre of mass leaves the feet.
 */
function act(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanShiftStandingWeight>,
): IAutoMovieMotionHumanAuthoring.IAct {
  const { by, duration, hold = 0, returnSeconds } = context.params;
  AutoMovieMotionHumanRefusal.Bound.above("by", Math.abs(by), 0, "m");
  if (duration !== undefined)
    AutoMovieMotionHumanRefusal.Bound.above("duration", duration, 0, "s");
  const transfer: IAutoMovieMotionHumanPhases.Length =
    duration ?? { type: "range", range: TRANSFER };
  AutoMovieMotionHumanRefusal.Bound.least("hold", hold, 0, "s");
  if (returnSeconds !== undefined)
    AutoMovieMotionHumanRefusal.Bound.above(
      "returnSeconds",
      returnSeconds,
      0,
      "s",
    );
  if (context.entry.base.kind !== "standing")
    throw new AutoMovieMotionHumanRefusal({
      kind: "base",
      axis: "base",
      value: context.entry.base.kind,
      feasible: { kind: "alternatives", values: ["standing on both feet"] },
      reason: "a planted weight shift requires both feet planted on the ground",
      fix: "establish a standing pose on both feet before shifting",
    });
  // The support is convex and the hips travel straight, so a centre over the
  // feet at the full shift is over them all the way.
  const margin: number = AutoMovieMotionHumanBalance.measure(context, {
    posture: AutoMovieMotionHumanRoot.place(context.entry.posture, {
      point: { x: by, y: 0, z: 0 },
      yaw: 0,
    }),
  }).margin;
  if (margin < 0)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "by",
      value: by,
      reason: `the shifted centre of mass lies ${(-margin).toFixed(3)} m outside the feet`,
      fix: "reduce the lateral distance or widen the stance",
    });
  const phases: IAutoMovieMotionHumanPhases<ShiftInstant> =
    AutoMovieMotionHumanPhases.sequence<ShiftPhase, "returned">(context, {
      ...(returnSeconds === undefined ? {} : { names: { end: "returned" } }),
      phases:
        returnSeconds === undefined
          ? [
              { name: "transfer", length: transfer, fixed: true, event: false },
              { name: "shifted", length: hold, still: true },
            ]
          : [
              { name: "transfer", length: transfer, fixed: true, event: false },
              { name: "shifted", length: hold, still: true },
              { name: "release", length: returnSeconds, fixed: true },
            ],
    });
  return {
    phases,
    base: AutoMovieMotionHumanBase.stand(context, { phases }),
    decisive: "shifted",
    parts: [
      AutoMovieMotionHumanTrunk.lean(context, {
        phases,
        from: "start",
        to: "end",
        rise: phases.at("shifted"),
        fall: returnSeconds === undefined ? 0 : phases.duration - phases.at("release"),
        // The performer's left is a quarter turn from the facing.
        toward: { type: "heading", azimuth: by > 0 ? 90 : -90 },
        shift: Math.abs(by),
      }),
    ],
  };
}

/*
 * The shift's phases.
 */
type ShiftPhase = "transfer" | "shifted" | "release";

/*
 * The shift's instants.
 */
type ShiftInstant = ShiftPhase | "start" | "end" | "returned";

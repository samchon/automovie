import type {
  AutoMovieHumanSide,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPartLookAt,
  IAutoMovieMotionHumanPartReachArm,
  IAutoMovieMotionHumanPartTrunkCrouch,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieMotionHumanFrame } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanPhases } from "../../primitives/human/authoring/timing/AutoMovieMotionHumanPhases";
import type { AutoMovieMotionHumanCourt } from "../../templates/activity/sport/AutoMovieMotionHumanCourt";
import { readHumanPerformerBinding } from "../human-performance-reading/readHumanPerformerBinding";
import { admitHumanNumericRange } from "../human-refusal-diagnostics/admitHumanNumericRange";
import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
import { IDENTITY } from "../reference-frames/IDENTITY";
import { SIDES } from "../reference-frames/SIDES";
import { BASKETBALL_BOXOUT_CUTS } from "./BASKETBALL_BOXOUT_CUTS";
import { BASKETBALL_BOXOUT_KEYS } from "./BASKETBALL_BOXOUT_KEYS";
import type { BoxOutInstant } from "./BoxOutInstant";
import type { BoxOutPhase } from "./BoxOutPhase";
import { basketballGoal } from "./basketballGoal";
import { compileCourtBoxOut } from "./compileCourtBoxOut";

/**
 * Prepare a planted basketball box-out seal with a low crouch and wide bar arms.
 *
 * Keeps both feet planted while lowering the hips, pitching the trunk forward
 * into an athletic rebounding seal, and raising both forearms wide to hold
 * rebounding position legally (FIBA WABC Level 1 pp. 235–237).
 */
export function prepareCourtBoxOut(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanCourt.IBoxOut>,
): IAutoMovieResult<
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanPrepared | null
> {
  const {
    hold,
    at,
    opponent,
    depth = 0.095,
    pitch = 14,
    relax = 0.34,
    manner,
  }: AutoMovieMotionHumanCourt.IBoxOut = context.params;
  if (context.carrier !== undefined)
    return refuseHumanMotion(
      {
        kind: "base",
        axis: "over",
        value: context.carrier.name,
        reason: "the box-out seal holds both feet planted on the court",
        fix: "place boxOut on standing footing without a carrier",
      },
      context.entry.time,
      context.entry.posture.root,
    );
  for (const [axis, value, minimum, maximum, open, unit] of [
    ["hold", hold, 0, null, "minimum", "s"],
    ["depth", depth, 0, 0.2, "minimum", ""],
    ["pitch", pitch, 0, 35, undefined, "deg"],
    ["relax", relax, 0, null, undefined, "s"],
  ] as const) {
    const valid: ReturnType<typeof admitHumanNumericRange> =
      admitHumanNumericRange(axis, value, {
        kind: "range",
        minimum,
        maximum,
        ...(open === undefined ? {} : { open }),
        unit,
      });
    if (!valid.success) return valid;
  }
  if (opponent !== undefined) {
    if (opponent === context.subject)
      return refuseHumanMotion(
        {
          kind: "participant",
          axis: "opponent",
          value: opponent,
          reason: "the rebounder and boxed-out opponent share one performer",
          fix: "give a distinct opponent subject id",
        },
        context.entry.time,
      );
    const observed: ReturnType<typeof readHumanPerformerBinding> =
      readHumanPerformerBinding(context, opponent);
    if (!observed.success) return observed;
  }
  const returnsUpright: boolean = relax > 0;
  // The manner varies the clock, so each occurrence prepares its own.
  const clock: ReturnType<
    typeof AutoMovieMotionHumanPhases.sequenceResult<BoxOutPhase, "relax">
  > = AutoMovieMotionHumanPhases.sequenceResult(context, {
    phases: returnsUpright
      ? [
          { name: "set", length: 0.32, event: false },
          { name: "ready", length: hold, still: true },
          { name: "relax", length: relax },
        ]
      : [
          { name: "set", length: 0.32, event: false },
          { name: "ready", length: hold, still: true },
        ],
    ...(returnsUpright ? {} : { names: { end: "relax" as const } }),
    ...(manner === undefined ? {} : { manner }),
  });
  if (!clock.success) return clock;
  const phases: IAutoMovieMotionHumanPhases<BoxOutInstant> = clock.value;
  // Each operand is read only when the composition reaches it.
  const operands: IAutoMovieMotionHumanOperand<BoxOutInstant>[] = [
    {
      type: "trunkCrouch",
      get props(): IAutoMovieMotionHumanPartTrunkCrouch<BoxOutInstant>["props"] {
        return {
          start: "start",
          end: "end",
          rise: phases.time("ready"),
          fall: returnsUpright
            ? AutoMovieMotionHumanPhases.span(phases, "relax", "end")
            : 0,
          depth: AutoMovieMotionHumanFrame.distance(context, "stature", depth),
          pitch,
        };
      },
    },
    ...SIDES.map(
      (
        side: AutoMovieHumanSide,
      ): IAutoMovieMotionHumanPartReachArm<BoxOutInstant> => ({
        type: "reachArm",
        get props(): IAutoMovieMotionHumanPartReachArm<BoxOutInstant>["props"] {
          return {
            side,
            shape: "flat",
            recourse: [],
            stages: [
              {
                type: "goal",
                goal: basketballGoal(context, side, 0, BASKETBALL_BOXOUT_KEYS[side]),
                start: "ready",
                end: returnsUpright ? "relax" : "end",
              },
            ],
            ...(returnsUpright ? { back: "end" as const } : {}),
          };
        },
      }),
    ),
    ...(at === undefined
      ? []
      : [
          {
            type: "lookAt",
            get props(): IAutoMovieMotionHumanPartLookAt<BoxOutInstant>["props"] {
              return {
                start: "start",
                end: "end",
                target: { type: "world", transform: { position: at, rotation: IDENTITY } },
                recruit: "head",
                track: "frozen",
                ...(returnsUpright ? {} : { fall: 0 }),
              };
            },
          } satisfies IAutoMovieMotionHumanPartLookAt<BoxOutInstant>,
        ]),
  ];
  return withContactWarnings(
    compileCourtBoxOut[at === undefined ? 0 : 1]!(context, {
      clocks: [phases],
      operands,
      // The shared table keeps its identity in every occurrence.
      interrupts: BASKETBALL_BOXOUT_CUTS,
    }),
    clock,
  );
}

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
import { BASKETBALL_READY_KEYS } from "./BASKETBALL_READY_KEYS";
import type { ReadyInstant } from "./ReadyInstant";
import type { ReadyPhase } from "./ReadyPhase";
import type { ReadyWatch } from "./ReadyWatch";
import { basketballGoal } from "./basketballGoal";
import { compileCourtReady } from "./compileCourtReady";

/**
 * Prepare a planted athletic court ready stance with crouched knees, forward
 * trunk pitch, bent elbows and raised active hands.
 *
 * By default (`relax: 0`) the athlete remains in the crouched ready posture at
 * action end so holding or chaining directly into the next court or locomotion
 * beat never dips back into an upright attention pose.
 */
export function prepareCourtReady(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanCourt.IReady>,
): IAutoMovieResult<
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanPrepared | null
> {
  const {
    hold,
    at,
    opponent,
    depth = 0.1,
    pitch = 16,
    set = 0.28,
    relax = 0,
    manner,
  }: AutoMovieMotionHumanCourt.IReady = context.params;
  if (context.carrier !== undefined)
    return refuseHumanMotion(
      {
        kind: "base",
        axis: "over",
        value: context.carrier.name,
        reason: "the athletic ready stance holds both feet planted on the court",
        fix: "place ready on standing footing without a carrier",
      },
      context.entry.time,
      context.entry.posture.root,
    );
  for (const [axis, value, minimum, maximum, open, unit] of [
    ["hold", hold, 0, null, "minimum", "s"],
    ["depth", depth, 0, 0.2, "minimum", ""],
    ["pitch", pitch, 0, 35, undefined, "deg"],
    ["set", set, 0, null, "minimum", "s"],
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
          reason: "the athlete and watched opponent share one performer",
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
    typeof AutoMovieMotionHumanPhases.sequenceResult<ReadyPhase, "relax">
  > = AutoMovieMotionHumanPhases.sequenceResult(context, {
    phases: returnsUpright
      ? [
          { name: "set", length: set, event: false },
          { name: "ready", length: hold, still: true },
          { name: "relax", length: relax },
        ]
      : [
          { name: "set", length: set, event: false },
          { name: "ready", length: hold, still: true },
        ],
    ...(returnsUpright ? {} : { names: { end: "relax" as const } }),
    ...(manner === undefined ? {} : { manner }),
  });
  if (!clock.success) return clock;
  const phases: IAutoMovieMotionHumanPhases<ReadyInstant> = clock.value;
  const watched: ReadyWatch | undefined =
    at !== undefined
      ? {
          target: {
            type: "world",
            transform: { position: at, rotation: IDENTITY },
          },
          track: "frozen",
        }
      : opponent !== undefined
        ? {
            target: { type: "site", entity: opponent, site: "sternum" },
            track: "live",
          }
        : undefined;
  // Each operand is read only when the composition reaches it.
  const operands: IAutoMovieMotionHumanOperand<ReadyInstant>[] = [
    {
      type: "trunkCrouch",
      get props(): IAutoMovieMotionHumanPartTrunkCrouch<ReadyInstant>["props"] {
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
      ): IAutoMovieMotionHumanPartReachArm<ReadyInstant> => ({
        type: "reachArm",
        get props(): IAutoMovieMotionHumanPartReachArm<ReadyInstant>["props"] {
          return {
            side,
            shape: "flat",
            recourse: [],
            stages: [
              {
                type: "goal",
                goal: basketballGoal(context, side, 0, BASKETBALL_READY_KEYS[side]),
                start: "ready",
                end: returnsUpright ? "relax" : "end",
              },
            ],
            ...(returnsUpright ? { back: "end" as const } : {}),
          };
        },
      }),
    ),
    ...(watched === undefined
      ? []
      : [
          {
            type: "lookAt",
            get props(): IAutoMovieMotionHumanPartLookAt<ReadyInstant>["props"] {
              return {
                start: "start",
                end: "end",
                ...watched,
                recruit: "head",
                ...(returnsUpright ? {} : { fall: 0 }),
              };
            },
          } satisfies IAutoMovieMotionHumanPartLookAt<ReadyInstant>,
        ]),
  ];
  return withContactWarnings(
    compileCourtReady[watched === undefined ? 0 : 1]!(context, {
      clocks: [phases],
      operands,
    }),
    clock,
  );
}

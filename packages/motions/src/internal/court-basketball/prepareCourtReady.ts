import type {
  AutoMovieHumanSide,
  AutoMovieMotionHumanChannel,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanFrame } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanLook } from "../../primitives/human/authoring/gaze/AutoMovieMotionHumanLook";
import { AutoMovieMotionHumanPhases } from "../../primitives/human/authoring/timing/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanReach } from "../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanTrunk } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanTrunk";
import type { AutoMovieMotionHumanCourt } from "../../templates/activity/sport/AutoMovieMotionHumanCourt";
import { readHumanPerformerBinding } from "../human-performance-reading/readHumanPerformerBinding";
import { admitHumanNumericRange } from "../human-refusal-diagnostics/admitHumanNumericRange";
import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";
import { joinHumanParts } from "../part-composition/joinHumanParts";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
import { IDENTITY } from "../reference-frames/IDENTITY";
import { SIDES } from "../reference-frames/SIDES";
import { BASKETBALL_READY_KEYS } from "./BASKETBALL_READY_KEYS";
import { basketballGoal } from "./basketballGoal";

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
  type Instant = "start" | "end" | "set" | "ready" | "relax";
  const clock: ReturnType<
    typeof AutoMovieMotionHumanPhases.sequenceResult<
      "set" | "ready" | "relax",
      "relax"
    >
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
  const phases: IAutoMovieMotionHumanPhases<Instant> = clock.value;
  const placed: ReturnType<typeof AutoMovieMotionHumanBase.enteredStanding> =
    AutoMovieMotionHumanBase.enteredStanding(context, { phases });
  if (!placed.success) return withContactWarnings(placed, clock);
  const base: IAutoMovieMotionHumanPreparedPart = placed.value;
  const crouch: ReturnType<typeof AutoMovieMotionHumanTrunk.crouch> =
    AutoMovieMotionHumanTrunk.crouch(context, {
      phases,
      start: "start",
      end: "end",
      rise: phases.time("ready"),
      fall: returnsUpright
        ? AutoMovieMotionHumanPhases.span(phases, "relax", "end")
        : 0,
      depth: AutoMovieMotionHumanFrame.distance(context, "stature", depth),
      pitch,
    });
  if (!crouch.success)
    return withContactWarnings(
      AutoMovieMotionHumanAuthoring.prepareResult(context, {
        phases,
        base,
        parts: [crouch],
        family: "ready",
      }),
      clock,
      placed,
    );
  const crouched: IAutoMovieMotionHumanActionContext =
    AutoMovieMotionHumanAuthoring.over(context, [base, crouch.value]);
  const watch: ReturnType<typeof AutoMovieMotionHumanLook.at> | undefined =
    at !== undefined
      ? AutoMovieMotionHumanLook.at(crouched, {
          phases,
          start: "start",
          end: "end",
          target: {
            type: "world",
            transform: { position: at, rotation: IDENTITY },
          },
          recruit: "head",
          track: "frozen",
          ...(returnsUpright ? {} : { fall: 0 }),
        })
      : opponent !== undefined
        ? AutoMovieMotionHumanLook.at(crouched, {
            phases,
            start: "start",
            end: "end",
            target: { type: "site", entity: opponent, site: "sternum" },
            recruit: "head",
            track: "live",
            ...(returnsUpright ? {} : { fall: 0 }),
          })
        : undefined;
  if (watch?.success === false)
    return withContactWarnings(
      AutoMovieMotionHumanAuthoring.prepareResult(context, {
        phases,
        base,
        parts: [crouch, watch],
        family: "ready",
      }),
      clock,
      placed,
      crouch,
    );
  const parts: IAutoMovieMotionHumanAuthoring.IPartOutcome[] = [
    crouch,
    ...SIDES.map(
      (
        side: AutoMovieHumanSide,
      ): IAutoMovieMotionHumanAuthoring.IPartOutcome => {
        const arm: ReturnType<typeof AutoMovieMotionHumanReach.prepareArm> =
          AutoMovieMotionHumanReach.prepareArm(crouched, {
            phases,
            side,
            shape: "flat",
            recourse: [],
            stages: [
              {
                type: "goal",
                goal: basketballGoal(
                  context,
                  side,
                  0,
                  BASKETBALL_READY_KEYS[side],
                ),
                start: "ready",
                end: returnsUpright ? "relax" : "end",
              },
            ],
            ...(returnsUpright ? { back: "end" as const } : {}),
          });
        return arm.success
          ? {
              ...arm,
              value: joinHumanParts([...arm.value.base, arm.value.part]),
            }
          : arm;
      },
    ),
    ...(watch === undefined
      ? []
      : [{ ...watch, value: { ...watch.value, events: [] } }]),
  ];
  const yields: readonly AutoMovieMotionHumanChannel[] | undefined =
    watch === undefined ? ["head"] : undefined;
  return withContactWarnings(
    AutoMovieMotionHumanAuthoring.prepareResult(context, {
      phases,
      base,
      parts,
      decisive: "ready",
      family: "ready",
      ...(yields === undefined ? {} : { yields }),
      interrupts: {
        any: [{ window: { start: 0, end: 1 }, kind: "inertialize", entry: 0 }],
      },
    }),
    clock,
    placed,
    crouch,
    watch,
  );
}

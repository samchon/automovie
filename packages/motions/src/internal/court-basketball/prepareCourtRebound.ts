import type {
  AutoMovieHumanSide,
  AutoMovieMotionHumanChannel,
  IAutoMovieMotionError,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieMotionHumanLook } from "../../primitives/human/authoring/gaze/AutoMovieMotionHumanLook";
import { AutoMovieMotionHumanHand } from "../../primitives/human/authoring/hand/AutoMovieMotionHumanHand";
import { AutoMovieMotionHumanFlight } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanFlight";
import { AutoMovieMotionHumanAuthoring } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanReach } from "../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanPhases } from "../../primitives/human/authoring/timing/AutoMovieMotionHumanPhases";
import type { AutoMovieMotionHumanCourt } from "../../templates/activity/sport/AutoMovieMotionHumanCourt";
import { admitHumanEntryBase } from "../action-entry/admitHumanEntryBase";
import { admitHumanEntryFreeHand } from "../action-entry/admitHumanEntryFreeHand";
import { admitHumanEntryPlanted } from "../action-entry/admitHumanEntryPlanted";
import { admitHumanNumericRange } from "../human-refusal-diagnostics/admitHumanNumericRange";
import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";
import { joinHumanParts } from "../part-composition/joinHumanParts";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
import { IDENTITY } from "../reference-frames/IDENTITY";
import { SIDES } from "../reference-frames/SIDES";
import { BASKETBALL_ACTION_CUTS } from "./BASKETBALL_ACTION_CUTS";
import { BASKETBALL_REBOUND_KEYS } from "./BASKETBALL_REBOUND_KEYS";
import { basketballGoal } from "./basketballGoal";

/**
 * Prepare a two-foot basketball rebound jump with high two-hand grab and chin secure.
 *
 * When `arms` is `"yield"`, leaves both arms and hands open for an overlaid
 * `AutoMovieMotionHumanCourt.stageCatch` to capture a live launched basketball
 * in mid-air at the jump's apex.
 */
export function prepareCourtRebound(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanCourt.IRebound>,
): IAutoMovieResult<
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanPrepared | null
> {
  const {
    at,
    apex = 0.34,
    to,
    push = 0.34,
    depth = 58,
    recover = 0.34,
    radius = 0.12,
    arms: armMode = "reach",
    manner,
  }: AutoMovieMotionHumanCourt.IRebound = context.params;
  if (context.carrier !== undefined)
    return refuseHumanMotion(
      {
        kind: "base",
        axis: "over",
        value: context.carrier.name,
        reason: "the rebound jump launches off two planted feet without a carrier",
        fix: "place the rebound on standing footing",
      },
      context.entry.time,
      context.entry.posture.root,
    );
  const entry: ReturnType<typeof admitHumanEntryBase> = admitHumanEntryBase(
    context,
    ["standing"],
  );
  if (!entry.success) return entry;
  const planted: ReturnType<typeof admitHumanEntryPlanted> =
    admitHumanEntryPlanted(context);
  if (!planted.success) return planted;
  if (armMode === "reach") {
    for (const side of SIDES) {
      const free: ReturnType<typeof admitHumanEntryFreeHand> =
        admitHumanEntryFreeHand(context, { side, axis: "arms" });
      if (!free.success) return free;
    }
  }
  for (const [axis, value, minimum, maximum, open, unit] of [
    ["push", push, 0, null, "minimum", "s"],
    ["apex", apex, 0, null, "minimum", "m"],
    ["depth", depth, 0, 130, undefined, "deg"],
    ["recover", recover, 0, null, undefined, "s"],
    ["radius", radius, 0, null, "minimum", "m"],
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
  const solved: ReturnType<typeof AutoMovieMotionHumanFlight.solve> =
    AutoMovieMotionHumanFlight.solve(context, {
      ...(to === undefined
        ? { start: { type: "root" as const }, end: { type: "root" as const } }
        : { start: "support" as const, end: to }),
      apex,
    });
  if (!solved.success) return solved;
  const flight: number = solved.value.duration;
  const landed: boolean = recover > 0;
  type Instant =
    | "start"
    | "end"
    | "load"
    | "gather"
    | "flight"
    | "grab"
    | "touchdown"
    | "secure";
  const clock: ReturnType<
    typeof AutoMovieMotionHumanPhases.sequenceResult<
      "load" | "gather" | "flight" | "grab" | "touchdown" | "secure",
      "touchdown"
    >
  > = AutoMovieMotionHumanPhases.sequenceResult(context, {
    phases: [
      { name: "load", length: 0.45 * push, event: false },
      { name: "gather", length: 0.55 * push },
      { name: "flight", length: 0.48 * flight, fixed: true, event: false },
      { name: "grab", length: 0.52 * flight, fixed: true },
      ...(landed
        ? [
            { name: "touchdown" as const, length: 0.4 * recover, event: false },
            { name: "secure" as const, length: 0.6 * recover },
          ]
        : []),
    ],
    ...(landed ? {} : { names: { end: "touchdown" as const } }),
    ...(manner === undefined ? {} : { manner }),
  });
  if (!clock.success) return withContactWarnings(clock, solved);
  const phases: IAutoMovieMotionHumanPhases<Instant> = clock.value;
  const propelled: ReturnType<typeof AutoMovieMotionHumanFlight.velocityFromPush> =
    AutoMovieMotionHumanFlight.velocityFromPush(
      solved.value,
      phases.time("flight"),
    );
  if (!propelled.success) return withContactWarnings(propelled, solved, clock);
  const launched: ReturnType<typeof AutoMovieMotionHumanFlight.prepareTakeoff> =
    AutoMovieMotionHumanFlight.prepareTakeoff(context, {
      phases,
      start: "start",
      time: "flight",
      feet: "both",
      velocity: propelled.value,
      depth,
      arms: false,
    });
  if (!launched.success)
    return withContactWarnings(launched, solved, clock, propelled);
  const underTakeoff: IAutoMovieMotionHumanActionContext =
    AutoMovieMotionHumanAuthoring.over(context, [launched.value.part]);
  const moved: ReturnType<typeof AutoMovieMotionHumanFlight.arc> =
    AutoMovieMotionHumanFlight.arc(underTakeoff, {
      phases,
      start: "flight",
      end: "touchdown",
      velocity: propelled.value,
    });
  if (!moved.success)
    return withContactWarnings(
      launched.value.compose({ phases, parts: [moved], family: "rebound" }),
      solved,
      clock,
      propelled,
    );
  const arcPart: IAutoMovieMotionHumanPreparedPart = landed
    ? ((
      { ends: _airborne, ...rest }: IAutoMovieMotionHumanPreparedPart,
    ): IAutoMovieMotionHumanPreparedPart => rest)(
        moved.value,
      )
    : moved.value;
  const bodyParts: IAutoMovieMotionHumanPreparedPart[] = [
    launched.value.part,
    arcPart,
  ];
  const parts: IAutoMovieMotionHumanAuthoring.IPartOutcome[] = [
    { ...moved, value: arcPart },
  ];
  if (landed) {
    const landing: ReturnType<typeof AutoMovieMotionHumanFlight.land> =
      AutoMovieMotionHumanFlight.land(
        AutoMovieMotionHumanAuthoring.over(context, bodyParts),
        {
          phases,
          time: "touchdown",
          end: "end",
          feet: "both",
        },
      );
    if (!landing.success)
      return withContactWarnings(
        launched.value.compose({
          phases,
          parts: [moved, landing],
          family: "rebound",
        }),
        solved,
        clock,
        propelled,
      );
    bodyParts.push(landing.value);
    parts.push(landing);
  }
  const bodyContext: IAutoMovieMotionHumanActionContext =
    AutoMovieMotionHumanAuthoring.over(context, bodyParts);
  const target: IAutoMovieMotionFrameTarget = {
    type: "world",
    transform: { position: at, rotation: IDENTITY },
  };
  const watch: ReturnType<typeof AutoMovieMotionHumanLook.at> =
    AutoMovieMotionHumanLook.at(bodyContext, {
      phases,
      start: "start",
      end: "end",
      target,
      recruit: "head",
      track: "frozen",
    });
  if (!watch.success) {
    parts.push(watch);
  } else {
    parts.push(watch.value);
    if (armMode === "reach") {
      for (const side of SIDES) {
        const arm: ReturnType<typeof AutoMovieMotionHumanReach.prepareArm> =
          AutoMovieMotionHumanReach.prepareArm(bodyContext, {
            phases,
            side,
            stages: [
              {
                type: "goal",
                goal: basketballGoal(
                  context,
                  side,
                  radius,
                  BASKETBALL_REBOUND_KEYS.load[side],
                ),
                start: "gather",
              },
              {
                type: "goal",
                goal: basketballGoal(
                  context,
                  side,
                  radius,
                  BASKETBALL_REBOUND_KEYS.grab[side],
                ),
                start: "grab",
              },
              {
                type: "goal",
                goal: basketballGoal(
                  context,
                  side,
                  radius,
                  BASKETBALL_REBOUND_KEYS.secure[side],
                ),
                start: landed ? "secure" : "touchdown",
                ...(landed ? { end: "end" as const } : {}),
              },
            ],
            recourse: [],
          });
        if (!arm.success) {
          parts.push(arm);
          break;
        }
        parts.push({
          ...arm,
          value: joinHumanParts([...arm.value.base, arm.value.part]),
        });
      }
      const fingers: ReturnType<typeof AutoMovieMotionHumanHand.shape>[] =
        SIDES.map(
          (
            side: AutoMovieHumanSide,
          ): ReturnType<typeof AutoMovieMotionHumanHand.shape> =>
            AutoMovieMotionHumanHand.shape(context, {
              phases,
              side,
              shape: "flat",
              start: "start",
            }),
        );
      parts.push(...fingers);
    }
  }
  const yields: readonly AutoMovieMotionHumanChannel[] | undefined =
    armMode === "yield"
      ? ["leftArm", "leftHand", "rightArm", "rightHand"]
      : undefined;
  return withContactWarnings(
    launched.value.compose({
      phases,
      parts,
      decisive: "grab",
      family: "rebound",
      ...(yields === undefined ? {} : { yields }),
      ...(landed ? { interrupts: BASKETBALL_ACTION_CUTS } : {}),
    }),
    solved,
    clock,
    propelled,
    watch,
  );
}

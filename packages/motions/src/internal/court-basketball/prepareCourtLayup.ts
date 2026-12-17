import type {
  AutoMovieHumanSide,
  IAutoMovieMotionError,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMoviePhysicalShapeSphere,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanCustody } from "../../primitives/human/authoring/custody/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanLook } from "../../primitives/human/authoring/gaze/AutoMovieMotionHumanLook";
import { AutoMovieMotionHumanHand } from "../../primitives/human/authoring/hand/AutoMovieMotionHumanHand";
import { AutoMovieMotionHumanFlight } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanFlight";
import { AutoMovieMotionHumanEntry } from "../../primitives/human/authoring/navigation/AutoMovieMotionHumanEntry";
import { AutoMovieMotionHumanAuthoring } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanReach } from "../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanPhases } from "../../primitives/human/authoring/timing/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanDominance } from "../../primitives/human/authoring/variation/AutoMovieMotionHumanDominance";
import type { AutoMovieMotionHumanCourt } from "../../templates/activity/sport/AutoMovieMotionHumanCourt";
import { admitHumanEntryBase } from "../action-entry/admitHumanEntryBase";
import { admitHumanEntryFreeHand } from "../action-entry/admitHumanEntryFreeHand";
import { admitHumanEntryHeld } from "../action-entry/admitHumanEntryHeld";
import { admitHumanEntryPlanted } from "../action-entry/admitHumanEntryPlanted";
import { admitHumanNumericRange } from "../human-refusal-diagnostics/admitHumanNumericRange";
import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";
import { joinHumanParts } from "../part-composition/joinHumanParts";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
import { IDENTITY } from "../reference-frames/IDENTITY";
import { SIDES } from "../reference-frames/SIDES";
import { BASKETBALL_ACTION_CUTS } from "./BASKETBALL_ACTION_CUTS";
import { BASKETBALL_LAYUP_KEYS } from "./BASKETBALL_LAYUP_KEYS";
import type { IBasketballHeldGrip } from "./IBasketballHeldGrip";
import { basketballGoal } from "./basketballGoal";
import { basketballLaunchAim } from "./basketballLaunchAim";
import { basketballSphere } from "./basketballSphere";

/**
 * Prepare a basketball layup from a running one-foot stride or a two-foot jump-stop.
 *
 * One-foot takeoffs carry the incoming running horizontal velocity straight into
 * the push and ballistic arc (WABC Vol. 1 pp. 201–202); two-foot jump-stops push
 * from a stationary planted stance and can land in the same action.
 */
export function prepareCourtLayup(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanCourt.ILayup>,
): IAutoMovieResult<
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanPrepared | null
> {
  const {
    prop,
    at,
    hand,
    apex = 0.3,
    to,
    flightDuration,
    elevation,
    manner,
  }: AutoMovieMotionHumanCourt.ILayup = context.params;
  if (context.carrier !== undefined)
    return refuseHumanMotion(
      {
        kind: "base",
        axis: "over",
        value: context.carrier.name,
        reason: "the layup takes off into ballistic flight from its own footing",
        fix: "cut the approach run on the takeoff plant before playing layup",
      },
      context.entry.time,
      context.entry.posture.root,
    );
  const entry: ReturnType<typeof admitHumanEntryBase> = admitHumanEntryBase(
    context,
    ["standing"],
  );
  if (!entry.success) return entry;
  const leftPlanted: boolean = context.entry.feet.left.planted;
  const rightPlanted: boolean = context.entry.feet.right.planted;
  const feet: "both" | AutoMovieHumanSide =
    context.params.feet ??
    (leftPlanted && !rightPlanted
      ? "left"
      : rightPlanted && !leftPlanted
        ? "right"
        : "both");
  const push: number = context.params.push ?? (feet === "both" ? 0.34 : 0.24);
  const depth: number = context.params.depth ?? (feet === "both" ? 55 : 48);
  const recover: number = context.params.recover ??
    (feet === "both" ? 0.32 : 0);
  const planted: ReturnType<typeof admitHumanEntryPlanted> =
    admitHumanEntryPlanted(context, feet === "both" ? undefined : [feet]);
  if (!planted.success) return planted;
  const held: ReturnType<typeof admitHumanEntryHeld> = admitHumanEntryHeld(
    context,
    { prop, axis: "prop" },
  );
  if (!held.success) return held;
  const admittedSphere: ReturnType<typeof basketballSphere> = basketballSphere(
    context,
    prop,
  );
  if (!admittedSphere.success) return admittedSphere;
  const sphere: IAutoMoviePhysicalShapeSphere = admittedSphere.value;
  const carrying: readonly AutoMovieHumanSide[] =
    AutoMovieMotionHumanEntry.holding(context, prop);
  const shootSide: AutoMovieHumanSide =
    hand ??
    (carrying.length === 1
      ? carrying[0]!
      : AutoMovieMotionHumanDominance.hand(context));
  if (!carrying.includes(shootSide))
    return refuseHumanMotion(
      {
        kind: "affordance",
        axis: "prop",
        value: prop,
        reason: `the finishing ${shootSide} hand must hold ${prop} at entry`,
        fix: "enter holding the ball in the finishing hand or in both hands",
      },
      context.entry.time,
    );
  for (const side of SIDES) {
    if (carrying.includes(side)) continue;
    const free: ReturnType<typeof admitHumanEntryFreeHand> =
      admitHumanEntryFreeHand(context, { side, axis: "prop" });
    if (!free.success) return free;
  }
  for (const [axis, value, minimum, maximum, open, unit] of [
    ["push", push, 0, null, "minimum", "s"],
    ["apex", apex, 0, null, "minimum", "m"],
    ["depth", depth, 0, 130, undefined, "deg"],
    ["recover", recover, 0, null, undefined, "s"],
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
  const effectiveDuration: number | undefined =
    flightDuration ?? (elevation === undefined ? 0.35 : undefined);
  const aimResult: ReturnType<typeof basketballLaunchAim> = basketballLaunchAim(
    at,
    effectiveDuration,
    elevation,
    58,
  );
  if (!aimResult.success) return aimResult;
  const grips: Partial<Record<AutoMovieHumanSide, IBasketballHeldGrip>> = {};
  const gripWarnings: ReturnType<typeof AutoMovieMotionHumanCustody.preparePalmGrip>[] = [];
  for (const side of carrying) {
    const palmGrip: ReturnType<typeof AutoMovieMotionHumanCustody.preparePalmGrip> =
      AutoMovieMotionHumanCustody.preparePalmGrip(context, prop, "grip", side);
    if (!palmGrip.success)
      return withContactWarnings(palmGrip, ...gripWarnings);
    gripWarnings.push(palmGrip);
    grips[side] = { prop, side, rotation: palmGrip.value };
  }
  const solved: ReturnType<typeof AutoMovieMotionHumanFlight.solve> =
    AutoMovieMotionHumanFlight.solve(context, {
      ...(to === undefined
        ? { start: { type: "root" as const }, end: { type: "root" as const } }
        : { start: "support" as const, end: to }),
      apex,
    });
  if (!solved.success) return withContactWarnings(solved, ...gripWarnings);
  const flight: number = solved.value.duration;
  const landed: boolean = recover > 0;
  type Instant =
    | "start"
    | "end"
    | "load"
    | "gather"
    | "flight"
    | "release"
    | "follow"
    | "touchdown";
  const clock: ReturnType<
    typeof AutoMovieMotionHumanPhases.sequenceResult<
      "load" | "gather" | "flight" | "release" | "follow" | "touchdown",
      "touchdown"
    >
  > = AutoMovieMotionHumanPhases.sequenceResult(context, {
    phases: [
      { name: "load", length: 0.4 * push, event: false },
      { name: "gather", length: 0.6 * push },
      { name: "flight", length: 0.48 * flight, fixed: true, event: false },
      { name: "release", length: 0.24 * flight, fixed: true },
      { name: "follow", length: 0.28 * flight, fixed: true },
      ...(landed
        ? [{ name: "touchdown" as const, length: recover, event: false }]
        : []),
    ],
    ...(landed ? {} : { names: { end: "touchdown" as const } }),
    ...(manner === undefined ? {} : { manner }),
  });
  if (!clock.success)
    return withContactWarnings(clock, ...gripWarnings, solved);
  const phases: IAutoMovieMotionHumanPhases<Instant> = clock.value;
  let velocity: IAutoMovieVector3;
  if (feet === "both") {
    const propelled: ReturnType<typeof AutoMovieMotionHumanFlight.velocityFromPush> =
      AutoMovieMotionHumanFlight.velocityFromPush(
        solved.value,
        phases.time("flight"),
      );
    if (!propelled.success)
      return withContactWarnings(propelled, ...gripWarnings, solved, clock);
    velocity = propelled.value;
  } else if (to === undefined) {
    const incoming: IAutoMovieVector3 = context.entry.velocity.linear;
    velocity = {
      x: incoming.x,
      y: solved.value.velocity.y,
      z: incoming.z,
    };
  } else {
    velocity = solved.value.velocity;
  }
  const launched: ReturnType<typeof AutoMovieMotionHumanFlight.prepareTakeoff> =
    AutoMovieMotionHumanFlight.prepareTakeoff(context, {
      phases,
      start: "start",
      time: "flight",
      feet,
      velocity,
      depth,
      arms: false,
    });
  if (!launched.success)
    return withContactWarnings(launched, ...gripWarnings, solved, clock);
  const underTakeoff: IAutoMovieMotionHumanActionContext =
    AutoMovieMotionHumanAuthoring.over(context, [launched.value.part]);
  const moved: ReturnType<typeof AutoMovieMotionHumanFlight.arc> =
    AutoMovieMotionHumanFlight.arc(underTakeoff, {
      phases,
      start: "flight",
      end: "touchdown",
      velocity,
    });
  if (!moved.success)
    return withContactWarnings(
      launched.value.compose({ phases, parts: [moved], family: "layup" }),
      ...gripWarnings,
      solved,
      clock,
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
          feet: feet === "both" ? "both" : feet,
        },
      );
    if (!landing.success)
      return withContactWarnings(
        launched.value.compose({
          phases,
          parts: [moved, landing],
          family: "layup",
        }),
        ...gripWarnings,
        solved,
        clock,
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
  const arms: IAutoMovieMotionHumanPreparedPart[] = [];
  if (!watch.success) {
    parts.push(watch);
  } else {
    const backInstant: Instant = landed ? "end" : "touchdown";
    for (const side of SIDES) {
      const isFinisher: boolean = side === shootSide;
      const grip: IBasketballHeldGrip | undefined = grips[side];
      const table = isFinisher
        ? BASKETBALL_LAYUP_KEYS.finish
        : BASKETBALL_LAYUP_KEYS.guard;
      const finishSpec = BASKETBALL_LAYUP_KEYS.finish;
      const heldSpec = (key: "gather" | "lift" | "release") =>
        isFinisher
          ? finishSpec[key][side]
          : {
              ...table[key][side],
              x: -finishSpec[key][shootSide].x,
              y: finishSpec[key][shootSide].y,
              z: finishSpec[key][shootSide].z,
            };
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
                sphere.radius,
                grip === undefined ? table.gather[side] : heldSpec("gather"),
                grip,
              ),
              start: "gather",
              ...(grip === undefined ? {} : { touch: true as const }),
            },
            {
              type: "goal",
              goal: basketballGoal(
                context,
                side,
                sphere.radius,
                grip === undefined ? table.lift[side] : heldSpec("lift"),
                grip,
              ),
              start: "flight",
              ...(grip === undefined ? {} : { touch: true as const }),
            },
            {
              type: "goal",
              goal: basketballGoal(
                context,
                side,
                sphere.radius,
                grip === undefined ? table.release[side] : heldSpec("release"),
                grip,
              ),
              start: "release",
              ...(grip === undefined ? {} : { touch: true as const }),
            },
            {
              type: "goal",
              goal: basketballGoal(
                context,
                side,
                sphere.radius,
                table.follow[side],
              ),
              start: "follow",
              ...(landed ? {} : { end: "touchdown" as const }),
            },
          ],
          ...(landed ? { back: backInstant } : {}),
          recourse: [],
        });
      if (!arm.success) {
        parts.push(arm);
        break;
      }
      const value: IAutoMovieMotionHumanPreparedPart = joinHumanParts([
        ...arm.value.base,
        arm.value.part,
      ]);
      parts.push({ ...arm, value });
      arms.push(value);
    }
  }
  if (watch.success && arms.length === SIDES.length) {
    const fingers: ReturnType<typeof AutoMovieMotionHumanHand.shape>[] =
      SIDES.map(
        (
          side: AutoMovieHumanSide,
        ): ReturnType<typeof AutoMovieMotionHumanHand.shape> =>
          AutoMovieMotionHumanHand.shape(context, {
            phases,
            side,
            shape: "flat",
            start: carrying.includes(side) ? "release" : "start",
          }),
      );
    parts.push(...fingers);
    if (
      fingers.every(
        (part: ReturnType<typeof AutoMovieMotionHumanHand.shape>): boolean =>
          part.success,
      )
    )
      parts.push(
        watch.value,
        AutoMovieMotionHumanCustody.prepareLaunch(
          AutoMovieMotionHumanAuthoring.over(bodyContext, arms),
          {
            phases,
            prop,
            sides: carrying,
            time: "release",
            aim: aimResult.value,
          },
        ),
      );
  }
  return withContactWarnings(
    launched.value.compose({
      phases,
      parts,
      decisive: "release",
      family: "jump",
      ...(landed ? { interrupts: BASKETBALL_ACTION_CUTS } : {}),
    }),
    ...gripWarnings,
    solved,
    clock,
    watch,
  );
}

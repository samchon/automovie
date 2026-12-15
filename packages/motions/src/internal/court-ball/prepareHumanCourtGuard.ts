import { AutoMovieCoreFilmTolerance, AutoMovieCoreMath } from "@automovie/core";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanCourtGuard,
  IAutoMovieMotionHumanFormation,
  IAutoMovieMotionHumanPerformerReader,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanWalkFacingYaw,
  IAutoMovieMotionHumanWalkParams,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanFrame } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanLook } from "../../primitives/human/authoring/gaze/AutoMovieMotionHumanLook";
import { AutoMovieMotionHumanPhases } from "../../primitives/human/authoring/timing/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanReach } from "../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanStep } from "../../primitives/human/authoring/foot/AutoMovieMotionHumanStep";
import { AutoMovieMotionHumanTrunk } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanTrunk";
import { SAMPLE } from "../ensemble/human-formation/SAMPLE";
import { WALK_FROUDE } from "../gait-admission/WALK_FROUDE";
import { readHumanPerformerBinding } from "../human-performance-reading/readHumanPerformerBinding";
import { admitHumanNumericRange } from "../human-refusal-diagnostics/admitHumanNumericRange";
import { readHumanValidation } from "../human-refusal-diagnostics/readHumanValidation";
import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";
import { GAIT_YIELDS } from "../locomotion/GAIT_YIELDS";
import { walkCuts } from "../locomotion/walkCuts";
import { walkWalking } from "../locomotion/walkWalking";
import { joinHumanParts } from "../part-composition/joinHumanParts";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
import { IDENTITY } from "../reference-frames/IDENTITY";
import { contestPalm } from "./prepare-high-hand-contest/contestPalm";

/** Follow the delayed attacker-to-goal line with a crouched stepping plan. */
export function prepareHumanCourtGuard(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanCourtGuard>,
): IAutoMovieResult<IAutoMovieMotionHumanPrepared, IAutoMovieMotionError, IAutoMovieMotionHumanPrepared | null> {
  const { opponent, protect, gap, seconds, bias = 0, contest }: IAutoMovieMotionHumanCourtGuard = context.params;
  for (const [axis, value, unit] of [
    ["gap", gap, "m"],
    ["seconds", seconds, "s"],
  ] as const) {
    const valid: ReturnType<typeof admitHumanNumericRange> = admitHumanNumericRange(
      axis,
      value,
      { kind: "range", minimum: 0, maximum: null, open: "minimum", unit },
    );
    if (!valid.success) return valid;
  }
  const reactionLag: number = context.params.reactionLag ??
    (0.22 - 0.04 * context.skill.axes.reaction);
  const lag: ReturnType<typeof admitHumanNumericRange> = admitHumanNumericRange(
    "reactionLag",
    reactionLag,
    {
      kind: "range",
      minimum: 0,
      maximum: null,
      unit: "s",
    },
  );
  if (!lag.success) return lag;
  if (opponent === context.subject)
    return refuseHumanMotion({
      kind: "participant",
      axis: "opponent",
      value: opponent,
      reason: "the defender and opponent share one performer",
      fix: "give the opponent's distinct subject id",
    });
  const observed: ReturnType<typeof readHumanPerformerBinding> =
    readHumanPerformerBinding(context, opponent);
  if (!observed.success) return observed;
  const attack: IAutoMovieMotionHumanPerformerReader = observed.value;
  if (protect === undefined || protect === null)
    return refuseHumanMotion({
      kind: "parameter",
      axis: "protect",
      value: protect,
      reason: "the guard needs a protected point or frame target",
      fix: "provide protect as a world point or frame target",
    });
  const at: ReturnType<typeof AutoMovieMotionHumanFrame.prepareAt> | undefined =
    "type" in protect
      ? AutoMovieMotionHumanFrame.prepareAt(context, { target: protect })
      : undefined;
  const warnings: IAutoMovieMotionError[] = [];
  const count: number = Math.ceil(seconds / SAMPLE);
  // Both endpoints are used, and the resulting trajectory must fit in an array.
  if (!(count < 2 ** 32 - 1))
    return refuseHumanMotion({
      kind: "parameter",
      axis: "seconds",
      value: seconds,
      reason: "the guard window has no representable trajectory at the gait sample rate",
      fix: "give the duration of one defensive exchange",
    });
  const samples: IAutoMovieMotionHumanFormation.ISample[] = [];
  const headings: IAutoMovieMotionHumanWalkFacingYaw.IKey[] = [];
  let refused: ReturnType<typeof refuseHumanMotion> | undefined;
  for (let i: number = 0; i <= count; ++i) {
    const local: number = i === count ? seconds : i * SAMPLE;
    const time: number = context.offset + local;
    const position: ReturnType<typeof readHumanValidation<IAutoMovieVector3>> =
      readHumanValidation(
        context,
        (): IAutoMovieVector3 => attack.root(Math.max(0, time - reactionLag)).position,
        local,
      );
    if (!position.success) {
      refused = position;
      break;
    }
    const attacker: IAutoMovieVector3 = position.value;
    let target: IAutoMovieVector3;
    if ("type" in protect) {
      const goal: ReturnType<NonNullable<typeof at>> = at!(local);
      if (!goal.success) {
        refused = goal;
        break;
      }
      warnings.push(...(goal.warnings ?? []));
      target = goal.value.position;
    } else target = protect;
    const dx: number = target.x - attacker.x;
    const dz: number = target.z - attacker.z;
    const length: number = Math.hypot(dx, dz);
    if (length < gap) {
      refused = refuseHumanMotion({
        kind: "reach",
        axis: "gap",
        value: gap,
        feasible: length === 0
          ? null
          : { kind: "range", minimum: 0, maximum: length, unit: "m", open: "minimum" },
        reason: `the opponent is only ${length.toFixed(2)} m from the protected point at ${time.toFixed(2)} s`,
        fix: "use a smaller gap, move the protected point, or end this guard before the opponent reaches it",
      }, time, attacker);
      break;
    }
    const x: number = dx / length;
    const z: number = dz / length;
    const across: number = x * gap + z * bias;
    const forward: number = z * gap - x * bias;
    headings.push({
      time: local,
      yaw: Math.atan2(-across, -forward) * 180 / Math.PI,
    });
    samples.push({
      time,
      x: attacker.x + across,
      y: 0,
      z: attacker.z + forward,
    });
  }
  if (refused !== undefined && samples.length < 2) return withContactWarnings(refused, { warnings });
  const last: IAutoMovieMotionHumanFormation.ISample = samples[samples.length - 1]!;
  const params: IAutoMovieMotionHumanWalkParams = {
    to: { x: last.x, y: last.y, z: last.z },
    facing: { type: "yaw", yaw: headings[0]!.yaw, keys: headings.slice(1) },
    armSwing: 0.35,
    station: {
      slot: 0,
      formation: {
        frame: { kind: "trajectory", samples },
        blocks: [
          {
            count: 1,
            layout: {
              kind: "line",
              files: 1,
              ranks: 1,
              spacing: { lateral: 1, depth: 1 },
            },
          },
        ],
      },
    },
  };
  const walking: ReturnType<typeof walkWalking> = walkWalking(
    WALK_FROUDE.normal,
  );
  const entry: IAutoMovieVector3 = context.entry.posture.root;
  const planted: boolean = context.entry.feet.left.planted && context.entry.feet.right.planted;
  const inPlace: boolean = planted && samples.every(({ x, z }: IAutoMovieMotionHumanFormation.ISample): boolean =>
    Math.hypot(x - entry.x, z - entry.z) <= AutoMovieCoreFilmTolerance.SITE,
  );
  if (inPlace) {
    const yaw: number = context.entry.posture.yaw;
    const limit: number = AutoMovieCoreFilmTolerance.SITE_ATTITUDE;
    const misaligned: IAutoMovieMotionHumanWalkFacingYaw.IKey | undefined =
      headings.find((heading: IAutoMovieMotionHumanWalkFacingYaw.IKey): boolean =>
        Math.abs(AutoMovieCoreMath.wrapDegrees(heading.yaw - yaw)) > limit);
    if (misaligned !== undefined) {
      const facing: ReturnType<typeof refuseHumanMotion> = refuseHumanMotion({
        kind: "base",
        axis: "facing",
        value: { yaw, required: misaligned.yaw, time: misaligned.time },
        reason: "the entered stance cannot face the opponent through the planted guard",
        fix: "turn the defender toward the opponent before the guard or author a stepping approach",
      }, context.offset + misaligned.time, entry);
      const refusal: typeof facing = withContactWarnings(facing, { warnings });
      if (misaligned.time === 0) return refusal;
      const prefixClock: ReturnType<typeof AutoMovieMotionHumanPhases.sequenceResult<"guarding">> = AutoMovieMotionHumanPhases.sequenceResult(
        context,
        {
          phases: [
            {
              name: "guarding",
              length: misaligned.time,
              fixed: true,
              event: false,
            },
          ],
        },
      );
      if (!prefixClock.success) return withContactWarnings({
        ...prefixClock, errors: [...refusal.errors, ...prefixClock.errors],
      }, refusal);
      const prefix: typeof prefixClock.value = prefixClock.value;
      const standing: ReturnType<typeof AutoMovieMotionHumanBase.enteredStanding> =
        AutoMovieMotionHumanBase.enteredStanding(context, { phases: prefix });
      if (!standing.success)
        return withContactWarnings({
          ...standing, errors: [...refusal.errors, ...standing.errors],
        }, refusal, prefixClock);
      return AutoMovieMotionHumanAuthoring.prepareResult(context, {
        phases: prefix,
        base: withContactWarnings(
          {
            success: false,
            value: standing.value,
            errors: refusal.errors,
          },
          refusal,
          prefixClock,
          standing,
        ),
        parts: [],
      });
    }
  }
  const route: ReturnType<typeof AutoMovieMotionHumanStep.gait> | undefined = inPlace
    ? undefined
    : AutoMovieMotionHumanStep.gait(
        { ...context, params },
        {
          gait: {
            ...walking,
            called: true,
            width: 0.2,
            lean: 7,
            bob: { mean: -0.1, amplitude: 0 },
          },
        },
      );
  const rejectedRoute: Extract<NonNullable<typeof route>, { success: false }> | undefined = route?.success === false
    ? route
    : undefined;
  warnings.push(...(refused?.warnings ?? []), ...(route?.warnings ?? []));
  const errors: IAutoMovieMotionError[] = [
    ...(refused?.errors ?? []),
    ...(rejectedRoute?.errors ?? []),
  ];
  if (rejectedRoute?.value === null) return { success: false, value: null, errors, ...(warnings.length === 0 ? {} : { warnings }) };
  const gait: NonNullable<ReturnType<typeof AutoMovieMotionHumanStep.gait>["value"]> | undefined =
    route?.value ?? undefined;
  const requestedDuration: number = last.time - context.offset;
  const duration: number = Math.max(gait?.end ?? 0, requestedDuration);
  const clock: ReturnType<typeof AutoMovieMotionHumanPhases.sequenceResult<"guarding" | "contest" | "recover">> = AutoMovieMotionHumanPhases.sequenceResult(
    context,
    {
      phases: [
        { name: "guarding", length: 0.35 * duration, fixed: true, event: false },
        { name: "contest", length: 0.3 * duration, fixed: true, event: false },
        { name: "recover", length: 0.35 * duration, fixed: true, event: false },
      ],
    },
  );
  warnings.push(...(clock.warnings ?? []));
  if (!clock.success)
    return { ...clock, errors: [...errors, ...clock.errors], ...(warnings.length === 0 ? {} : { warnings }) };
  const phases: typeof clock.value = clock.value;
  // When the defensive footwork arrives before the requested guard window
  // ends, hold the settled crouched stance and its terminal foot plants for
  // the remainder of `seconds` instead of truncating the action early.
  const heldGait: IAutoMovieMotionHumanPreparedPart | undefined =
    gait === undefined
      ? undefined
      : gait.end < duration - 1e-6
        ? {
            ...gait,
            tracks: gait.tracks.map((track) => {
              if (track.end < gait.end - 1e-6) return track;
              if (track.type === "posture") {
                const limit: number = gait.end;
                return {
                  ...track,
                  end: duration,
                  read: (t: number) => track.read(Math.min(t, limit)),
                  ...(track.prepareRead === undefined
                    ? {}
                    : {
                        prepareRead: (channels) => {
                          const bound = track.prepareRead!(channels);
                          return (t: number) => bound(Math.min(t, limit));
                        },
                      }),
                };
              }
              return { ...track, end: duration };
            }),
            contacts: gait.contacts.map((contact) => {
              const scale: number = gait.end / duration;
              return {
                ...contact,
                start: contact.start * scale,
                end: contact.end >= 1 - 1e-6 ? 1 : contact.end * scale,
              };
            }),
          }
        : gait;
  const placed: ReturnType<typeof AutoMovieMotionHumanBase.enteredStanding> = heldGait === undefined
    ? AutoMovieMotionHumanBase.enteredStanding(context, { phases })
    : { success: true, value: heldGait };
  if (!placed.success)
    return withContactWarnings({ ...placed, errors: [...errors, ...placed.errors] }, { warnings });
  warnings.push(...(placed.warnings ?? []));
  const notices: Pick<typeof placed, "warnings"> = warnings.length === 0
    ? {}
    : { warnings };
  const base: IAutoMovieMotionHumanPreparedPart = placed.value;
  if (errors.length > 0) return AutoMovieMotionHumanAuthoring.prepareResult(context, {
    phases,
    base: { success: false, errors, value: base, ...notices },
    parts: [],
  });
  const crouch: ReturnType<typeof AutoMovieMotionHumanTrunk.crouch> | undefined = gait === undefined
    ? AutoMovieMotionHumanTrunk.crouch(context, {
        phases,
        start: "start",
        end: "end",
        rise: phases.time("contest"),
        fall: 0,
        depth: 0.1,
        pitch: 7,
      })
    : undefined;
  if (crouch?.success === false)
    return withContactWarnings(AutoMovieMotionHumanAuthoring.prepareResult(context, {
      phases, base, parts: [crouch],
    }), notices);
  const parts: IAutoMovieMotionHumanPreparedPart[] = crouch === undefined
    ? []
    : [crouch.value];
  const traveling: IAutoMovieMotionHumanActionContext = AutoMovieMotionHumanAuthoring.over(
    context,
    [base, ...parts],
  );
  const watch: ReturnType<typeof AutoMovieMotionHumanLook.at> = AutoMovieMotionHumanLook.at(
    traveling,
    {
      phases,
      start: "start",
      end: "end",
      target: { type: "site", entity: opponent, site: "sternum" },
      recruit: "auto",
      track: "live",
      delay: reactionLag,
      fall: 0,
    },
  );
  if (!watch.success) return withContactWarnings(AutoMovieMotionHumanAuthoring.prepareResult(context, {
    phases, base, parts: [...parts, watch],
  }), notices, crouch);
  parts.push(watch.value);
  const assembled: IAutoMovieMotionHumanAuthoring.IPartOutcome[] = [...parts];
  if (contest !== undefined) {
    const contextAtContest: IAutoMovieMotionHumanActionContext = AutoMovieMotionHumanAuthoring.over(
      context,
      [base, ...parts],
    );
    const arm: ReturnType<typeof AutoMovieMotionHumanReach.prepareArm> = AutoMovieMotionHumanReach.prepareArm(
      contextAtContest,
      {
        phases,
        side: contest,
        shape: "flat",
        recourse: [],
        // Guide the elbow forward and slightly up/out in front of the shoulder
        // so raising and holding the high contest hand stays cleanly in the
        // forward-elevation plane without flipping across the shoulder pole or
        // flaring backward.
        elbow: {
          type: "pole",
          target: {
            type: "offset",
            of: { type: "place", name: "shoulder", side: contest },
            transform: {
              position: AutoMovieMotionHumanFrame.armOffset(context, contest, {
                x: 0.2,
                y: 0.15,
                z: 0.55,
              }),
              rotation: IDENTITY,
            },
          },
        },
        stages: [
          {
            type: "goal",
            goal: contestPalm(context, contest, 0.72, 0.42),
            start: "contest",
            end: "recover",
          },
        ],
        back: "end",
      },
    );
    assembled.push(
      arm.success
        ? { ...arm, value: joinHumanParts([...arm.value.base, arm.value.part]) }
        : arm,
    );
  }
  const result: ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> = AutoMovieMotionHumanAuthoring.prepareResult(
    context,
    {
      phases,
      base,
      parts: assembled,
      family: "walk",
      yields: GAIT_YIELDS,
      interrupts: gait === undefined
        ? {
            any: [
              { window: { start: 0, end: 1 }, kind: "inertialize", entry: 0 },
            ],
          }
        : walkCuts,
    },
  );
  return withContactWarnings(result, notices, crouch, watch);
}

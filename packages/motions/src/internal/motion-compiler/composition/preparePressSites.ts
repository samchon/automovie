import {
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
  type AutoMovieCoreMotionKeyCurve,
} from "@automovie/core";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionError,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanPartPressSites,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPreparedDrive,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPreparedJoint,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanReach,
  IAutoMoviePose,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanPosture as Posture } from "../../../primitives/human/posture/AutoMovieMotionHumanPosture";
import { AutoMovieMotionHumanPhases as PhaseCompiler } from "../../../primitives/human/authoring/timing/AutoMovieMotionHumanPhases";
import { prepareHumanPart } from "../../action-preparation/prepareHumanPart";
import { preparePoseBones } from "../../body-kinematics/preparePoseBones";
import { prepareFitHumanDigits } from "../../body-kinematics/prepareFitHumanDigits";
import { defaultsValue } from "../../defaults/defaultsValue";
import { readHumanDigitBones } from "../../hand-kinematics/readHumanDigitBones";
import { HUMAN_DIGIT_NAMES } from "../../hand-kinematics/HUMAN_DIGIT_NAMES";
import { MIN_FACING } from "../../gesture-vocabulary/phrases/human-hand-sequence/MIN_FACING";
import { readPhaseInstant } from "../timing/readPhaseInstant";
import { refuseHumanMotion } from "../../human-refusal-diagnostics/refuseHumanMotion";
import { joinHumanParts } from "../../part-composition/joinHumanParts";
import { withContactWarnings } from "../../partner-contact/withContactWarnings";
import { prepareHumanBeneathObservation } from "../../reference-frames/prepareHumanBeneathObservation";
import { prepareReferenceFrameAt } from "../../reference-frames/prepareReferenceFrameAt";
import { prepareFrame as prepareHandFrame } from "../../hand-placement/human-hand/prepareFrame";
import { reachArm } from "../../reach/reachArm";
import { prepareHumanDriveCurve } from "../../prepared-tracks/prepareHumanDriveCurve";
import { prepareHumanJointTrack } from "../../prepared-tracks/prepareHumanJointTrack";
import { compileHumanJointStops } from "../composition/compileHumanJointStops";
import type { IPressSitesAssignment } from "../../press-sites/IPressSitesAssignment";
import type { IPressSitesSchedule } from "../../press-sites/IPressSitesSchedule";
import { digitBoneOf } from "../../press-sites/digitBoneOf";
import { preparePressSitesAssignments } from "../../press-sites/preparePressSitesAssignments";
import { preparePressSitesSchedule } from "../../press-sites/preparePressSitesSchedule";
import { UP } from "../../reference-frames/UP";
import { IDENTITY } from "../../reference-frames/IDENTITY";
import { ZERO } from "../../reference-frames/ZERO";

/** Prepare a press row's real hand, digit and target motion on the action clock. */
export function preparePressSites(
  context: IAutoMovieMotionHumanActionContext,
  phases: IAutoMovieMotionHumanPhases<string>,
  props: IAutoMovieMotionHumanPartPressSites.IProps<string>,
  path: string,
): IAutoMovieResult<IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionError, null> {
  if (props.arms !== undefined && props.arms !== "kept")
    return refuseHumanMotion({
      kind: "parameter",
      axis: `${path}.props.arms`,
      value: props.arms,
      reason: "the compiler only keeps or carries the arms for presses",
      fix: 'leave arms absent to carry the hands, or state "kept"',
    }, context.offset);
  const start = readPhaseInstant(context, phases, props.start, `${path}.props.start`);
  if (!start.success) return start;
  const base = props.time === undefined
    ? start
    : readPhaseInstant(context, phases, props.time, `${path}.props.time`);
  if (!base.success) return base;
  const end = props.end === undefined
    ? undefined
    : readPhaseInstant(context, phases, props.end, `${path}.props.end`);
  if (end !== undefined && !end.success) return end;
  const startTime: number = start.value as number;
  const baseTime: number = base.value as number;
  const endTime: number | undefined = end === undefined ? undefined : (end.value as number);
  if (baseTime < startTime)
    return refuseHumanMotion({
      kind: "parameter",
      axis: `${path}.props.time`,
      value: props.time,
      reason: "the press row's time origin cannot precede its start",
      fix: "place time at or after start",
    }, context.offset + startTime);
  if (endTime !== undefined && endTime < startTime)
    return refuseHumanMotion({
      kind: "parameter",
      axis: `${path}.props.end`,
      value: props.end,
      reason: "the press row cannot end before it starts",
      fix: "place end at or after start",
    }, context.offset + startTime);
  const scheduled = preparePressSitesSchedule(
    context,
    `${path}.props`,
    props,
    {
      frameTime: baseTime,
      resolveInstant(value, at): IAutoMovieResult<number, IAutoMovieMotionError, null> {
        if (typeof value === "number") return { success: true, value };
        const resolved = readPhaseInstant(context, phases, value, at);
        return resolved.success
          ? { success: true, value: resolved.value - baseTime }
          : resolved;
      },
    },
  );
  if (!scheduled.success) return scheduled;
  const schedule: IPressSitesSchedule = scheduled.value;
  let lastRest: number = startTime;
  for (const [index, entry] of schedule.entries.entries()) {
    const touch: number = baseTime + entry.touch;
    const time: number = baseTime + entry.time;
    const rest: number = baseTime + entry.rest;
    if (touch < startTime || rest > phases.end)
      return refuseHumanMotion({
        kind: "parameter",
        axis: `${path}.props.contacts[${index}]`,
        value: [touch, rest],
        reason: "a press must touch and rest inside the action between start and end",
        fix: "place its instants inside the row's window",
      }, context.offset + time);
    lastRest = Math.max(lastRest, rest);
  }
  if (endTime !== undefined && endTime < lastRest)
    return refuseHumanMotion({
      kind: "parameter",
      axis: `${path}.props.end`,
      value: props.end,
      reason: "the hands cannot return before the last press rests",
      fix: "place end at or after the last contact's rest",
    }, context.offset + endTime);
  if (endTime !== undefined && endTime > phases.end)
    return refuseHumanMotion({
      kind: "parameter",
      axis: `${path}.props.end`,
      value: props.end,
      reason: "the hands' return must lie inside the action",
      fix: "place end at or before the action ends",
    }, context.offset + endTime);
  const assignments = preparePressSitesAssignments(
    context,
    props,
    (index) => baseTime + schedule.entries[index]!.time,
    `${path}.props`,
  );
  if (!assignments.success) return assignments;
  const resolved: IPressSitesAssignment[] = assignments.value.map(
    (assignment) => ({
      ...assignment,
      travel: schedule.entries[assignment.index]!.travel,
    }),
  );
  const warnings: IAutoMovieMotionError[] = [];
  const drives = prepareDrives(context, resolved, baseTime, schedule, path);
  if (!drives.success) return withContactWarnings(drives, { warnings });
  warnings.push(...(drives.warnings ?? []));
  const pieces: IAutoMovieMotionHumanPreparedPart[] = [];
  const animations = prepareMotion();
  if (!animations.success) return withContactWarnings(animations, { warnings });
  warnings.push(...(animations.warnings ?? []));
  pieces.push(animations.value);
  const events: IAutoMovieMotionEvent[] = schedule.entries.map(
    (entry, index): IAutoMovieMotionEvent => ({
      name: `press${index + 1}`,
      time: baseTime + entry.time,
    }),
  );
  const assembly: IAutoMovieMotionHumanPreparedPart = joinHumanParts([
    ...pieces,
    prepareHumanPart({
      events,
      defaults: schedule.defaults,
      variations: schedule.variations,
      drives: drives.value,
    }),
  ]);
  return withContactWarnings({ success: true, value: assembly }, { warnings });

  function prepareMotion(): IAutoMovieResult<IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionError, null> {
    if (props.arms === "kept") return prepareKeptMotion();
    return prepareCarriedMotion();
  }

  function prepareKeptMotion(): IAutoMovieResult<IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionError, null> {
    const parts: IAutoMovieMotionHumanPreparedPart[] = [];
    const beneath = prepareHumanBeneathObservation(context, phases.end);
    const fit = prepareFitHumanDigits(context.body);
    const display = Posture.prepareDisplay(context.body, context.entry.pose);
    const framing = preparePoseBones(context.body);
    let touchTolerance: number | undefined;
    let touchUse: IAutoMovieMotionHumanDefault.IUse | undefined;
    const localWarnings: IAutoMovieMotionError[] = [];
    for (const side of ["left", "right"] as const) {
      const own = resolved.filter((assignment) => assignment.side === side);
      if (own.length === 0) continue;
      const digitBones: readonly AutoMovieHumanoidBone[] = HUMAN_DIGIT_NAMES.flatMap(
        (name): AutoMovieHumanoidBone[] => {
          const bones = readHumanDigitBones(side, name);
          return bones.every((bone) =>
            context.body.topology.reachableBones.includes(bone),
          )
            ? bones
            : [];
        },
      );
      const initial: Record<string, IAutoMovieVector3> = {};
      for (const bone of digitBones) {
        const joint = context.entry.pose.joints.find((item) => item.bone === bone);
        initial[bone] = {
          x: joint?.flexion ?? 0,
          y: joint?.abduction ?? 0,
          z: joint?.twist ?? 0,
        };
      }
      type IStaged = {
        time: number;
        stop: true;
        angles: Record<string, IAutoMovieVector3>;
      };
      const staged: IStaged[] = [];
      function stage(time: number, angles: Record<string, IAutoMovieVector3>): void {
        const last = staged.at(-1);
        if (last !== undefined && last.time === time) staged[staged.length - 1] = { time, stop: true, angles };
        else staged.push({ time, stop: true, angles });
      }
      const times: number[] = [
        ...new Set(
          own.flatMap((assignment) => {
            const entry = schedule.entries[assignment.index]!;
            return [entry.touch, entry.time, entry.lift, entry.rest].map(
              (value) => baseTime + value,
            );
          }),
        ),
      ].sort((a, b) => a - b);
      if (times.length === 0 || times[0]! > startTime)
        stage(startTime, { ...initial });
      for (const time of times) {
        const active = own.flatMap((assignment) => {
          const entry = schedule.entries[assignment.index]!;
          const touch = baseTime + entry.touch;
          const down = baseTime + entry.time;
          const lift = baseTime + entry.lift;
          const rest = baseTime + entry.rest;
          if (time < touch - 1e-12 || time > rest + 1e-12) return [];
          const depth =
            time <= touch + 1e-12 || time >= rest - 1e-12
              ? 0
              : time >= down - 1e-12 && time <= lift + 1e-12
                ? 1
                : time < down
                  ? (time - touch) / (down - touch)
                  : (rest - time) / (rest - lift);
          return [{ assignment, depth }];
        });
        if (active.length === 0) {
          stage(time, staged.at(-1)?.angles ?? { ...initial });
          continue;
        }
        const goals: NonNullable<IAutoMovieMotionHumanPosture["digits"]> = {};
        const bound: {
          assignment: IPressSitesAssignment;
          point: IAutoMovieVector3;
          normal: IAutoMovieVector3;
        }[] = [];
        const frameReaderFailures: IAutoMovieMotionError[] = [];
        for (const { assignment, depth } of active) {
          const target = prepareReferenceFrameAt(context, {
            target: assignment.target,
          })(time);
          if (!target.success) {
            frameReaderFailures.push(...target.errors);
            continue;
          }
          const normal: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
            target.value.rotation,
            UP,
          );
          const point: IAutoMovieVector3 = AutoMovieCoreVector3.addScaled(
            target.value.position,
            normal,
            -assignment.travel * depth,
          );
          const goal = digitBoneOf(side, assignment.digit);
          const existing = goals[goal];
          if (
            existing !== undefined &&
            (AutoMovieCoreVector3.distance(existing.point, point) > 1e-9 ||
              AutoMovieCoreVector3.distance(existing.normal ?? normal, normal) > 1e-9)
          )
            return refuseHumanMotion({
              kind: "parameter",
              axis: `${path}.props.contacts[${assignment.index}].target`,
              value: assignment.digit,
              reason: "two simultaneous presses ask the same digit for different places",
              fix: "use different digits or separate their times",
            }, context.offset + time);
          goals[goal] = {
            point,
            normal,
            surface: assignment.digit.endsWith("Pad") ? "pad" : "tip",
            contact: true,
          };
          bound.push({ assignment, point, normal });
        }
        if (frameReaderFailures.length !== 0)
          return { success: false, value: null, errors: frameReaderFailures };
        const observed = beneath(time);
        if (!observed.success) return observed;
        localWarnings.push(...(observed.warnings ?? []));
        const pose: IAutoMoviePose = display(observed.value);
        const fitted = fit(pose, goals);
        const bones = framing(fitted);
        for (const { assignment, point, normal } of bound) {
          const actual = prepareHandFrame(
            context.body,
            side,
            assignment.digit,
          )(bones);
          const miss: number = AutoMovieCoreVector3.distance(actual.point, point);
          const facing: number = -AutoMovieCoreVector3.dot(actual.normal, normal);
          if (touchTolerance === undefined) {
            const read = defaultsValue(context, { key: "contact.touch" });
            touchUse = read.use;
            touchTolerance = read.value as number;
          }
          if (miss > touchTolerance || facing < MIN_FACING)
            return refuseHumanMotion({
              kind: "reach",
              axis: `${path}.props.contacts[${assignment.index}].target`,
              value: miss,
              feasible: {
                kind: "range",
                minimum: 0,
                maximum: touchTolerance,
                unit: "m",
              },
              reason: `the kept-arm digit misses its contact by ${miss.toFixed(3)} m or cannot oppose its normal at ${time.toFixed(3)} s`,
              fix: "bring the site within the digit's reach or let the arms carry the hand",
            }, context.offset + time, point);
        }
        const next: Record<string, IAutoMovieVector3> = {
          ...(staged.at(-1)?.angles ?? initial),
        };
        const byBone = new Map<AutoMovieHumanoidBone, AutoMoviePoseJoint>();
        for (const joint of fitted.joints) byBone.set(joint.bone, joint);
        for (const bone of digitBones) {
          const joint = byBone.get(bone);
          next[bone] = {
            x: joint?.flexion ?? 0,
            y: joint?.abduction ?? 0,
            z: joint?.twist ?? 0,
          };
        }
        stage(time, next);
      }
      if (endTime !== undefined && endTime > (staged.at(-1)?.time ?? startTime))
        stage(endTime, { ...initial });
      if (staged.length !== 0) {
        const compiled = compileHumanJointStops(staged);
        const startAt = staged[0]!.time;
        const endAt = phases.end;
        const tracks: IAutoMovieMotionHumanPreparedJoint[] = digitBones.map(
          (bone): IAutoMovieMotionHumanPreparedJoint => {
            const value = (key: IStaged): AutoMovieCoreMotionKeyCurve.IVectorKey["value"] =>
              key.angles[bone] ?? ZERO;
            if (compiled !== undefined) {
              const angles = compiled(value);
              if (angles !== undefined)
                return {
                  type: "joint",
                  start: startAt,
                  end: endAt,
                  bone,
                  angles,
                  blend: "replace",
                };
            }
            return prepareHumanJointTrack(
              {
                bone,
                start: startAt,
                end: endAt,
                blend: "replace",
                angles: staged.map((key) => ({
                  type: "stop",
                  time: key.time,
                  value: value(key),
                })),
              },
              "generatedStops",
            );
          },
        );
        parts.push(
          prepareHumanPart({
            tracks,
            defaults: touchUse === undefined ? [] : [touchUse],
          }),
        );
      }
    }
    if (parts.length === 0) return { success: true, value: prepareHumanPart({}) };
    return withContactWarnings(
      { success: true, value: joinHumanParts(parts) },
      { warnings: localWarnings },
    );
  }

  function prepareCarriedMotion(): IAutoMovieResult<IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionError, null> {
    const allStops: number[] = [startTime, ...(endTime === undefined ? [] : [endTime])];
    for (const entry of schedule.entries)
      allStops.push(
        baseTime + entry.touch,
        baseTime + entry.time,
        baseTime + entry.lift,
        baseTime + entry.rest,
      );
    const boundaries = [
      ...new Set([0, phases.end, ...allStops.filter((t) => t >= 0 && t <= phases.end)]),
    ].sort((a, b) => a - b);
    const segments: { name: string; length: number }[] = [];
    const instant = new Map<number, string>();
    for (let i = 0; i + 1 < boundaries.length; ++i) {
      const from = boundaries[i]!;
      const to = boundaries[i + 1]!;
      if (to <= from) continue;
      const name: string = `pressTick${i + 1}`;
      segments.push({ name, length: to - from });
      if (from === 0) instant.set(from, "start");
      else instant.set(from, name);
    }
    if (boundaries.at(-1) === phases.end) instant.set(phases.end, "end");
    if (segments.length === 0)
      return { success: true, value: prepareHumanPart({}) };
    const clock = PhaseCompiler.sequenceResult(context, {
      phases: segments.map(({ name, length }) => ({
        name,
        length,
        fixed: true,
        event: false,
      })),
    });
    if (!clock.success) return clock;
    const synthetic = clock.value;
    const instantAt = (time: number): string => {
      if (time === 0) return "start";
      if (time === phases.end) return "end";
      const name = instant.get(time);
      if (name !== undefined) return name;
      // A stop at the action end is the clock's end.
      if (Math.abs(time - phases.end) <= 1e-12) return "end";
      throw new Error(`Press tick ${time} was not laid on the synthetic clock`);
    };
    const parts: IAutoMovieMotionHumanPreparedPart[] = [];
    const localWarnings: IAutoMovieMotionError[] = [];
    for (const side of ["left", "right"] as const) {
      const own = resolved
        .filter((assignment) => assignment.side === side)
        .sort(
          (a, b) =>
            baseTime +
            schedule.entries[a.index]!.time -
            (baseTime + schedule.entries[b.index]!.time),
        );
      if (own.length === 0) continue;
      const stages: IAutoMovieMotionHumanReach.IStage<string>[] = [];
      let previousRest: number | undefined;
      for (const assignment of own) {
        const entry = schedule.entries[assignment.index]!;
        const touch = baseTime + entry.touch;
        const down = baseTime + entry.time;
        const lift = baseTime + entry.lift;
        const rest = baseTime + entry.rest;
        if (previousRest !== undefined && touch <= previousRest)
          return refuseHumanMotion({
            kind: "parameter",
            axis: `${path}.props.contacts[${assignment.index}].time`,
            value: baseTime + entry.time,
            reason: "two presses on one arm-carrying hand overlap",
            fix: "separate their times or keep the arms with arms kept",
          }, context.offset + touch);
        previousRest = rest;
        const stops = new Map<number, number>();
        for (const [time, depth] of [
          [touch, 0],
          [down, 1],
          [lift, 1],
          [rest, 0],
        ] as const) {
          const existing = stops.get(time);
          if (existing !== undefined && existing !== depth && entry.travel > 0)
            return refuseHumanMotion({
              kind: "parameter",
              axis: `${path}.props.contacts[${assignment.index}].rest`,
              value: baseTime + entry.time,
              reason: "a press needs distinct touch, hold and rest instants",
              fix: "give its descend, hold and lift time",
            }, context.offset + time);
          stops.set(time, depth);
        }
        for (const [time, depth] of [...stops.entries()].sort((a, b) => a[0] - b[0])) {
          const target = depth === 0
            ? assignment.target
            : {
                type: "offset" as const,
                of: assignment.target,
                transform: {
                  position: { x: 0, y: -assignment.travel * depth, z: 0 },
                  rotation: IDENTITY,
                },
              };
          stages.push({
            type: "goal",
            goal: {
              effector: {
                type: "hand",
                side,
                surface: assignment.digit,
              },
              target,
              align: "contact",
              track: "frozen",
            },
            start: instantAt(time),
            touch: true,
          });
        }
      }
      const arm = reachArm(context, {
        phases: synthetic,
        side,
        stages,
        start: instantAt(startTime),
        ...(endTime === undefined ? {} : { back: instantAt(endTime) }),
        shape: "flat",
      });
      if (!arm.success) return arm;
      localWarnings.push(...(arm.warnings ?? []));
      parts.push(arm.value);
    }
    if (parts.length === 0) return { success: true, value: prepareHumanPart({}) };
    return withContactWarnings(
      { success: true, value: joinHumanParts(parts) },
      { warnings: localWarnings },
    );
  }
}

type AutoMoviePoseJoint = IAutoMoviePose["joints"][number];

function prepareDrives(
  context: IAutoMovieMotionHumanActionContext,
  assignments: readonly IPressSitesAssignment[],
  base: number,
  schedule: IPressSitesSchedule,
  path: string,
): IAutoMovieResult<readonly IAutoMovieMotionHumanPreparedDrive[], IAutoMovieMotionError, null> {
  const grouped = new Map<
    string,
    {
      prop: string;
      articulation: string;
      rest: number;
      declared: number;
      stops: Map<number, number>;
    }
  >();
  for (const assignment of assignments) {
    const articulation = assignment.contact.drive;
    if (articulation === undefined) continue;
    const target = assignment.target;
    if (target.type !== "site" || target.entity === undefined)
      return refuseHumanMotion({
        kind: "parameter",
        axis: `${path}.props.contacts[${assignment.index}].drive`,
        value: articulation,
        reason: "a press drives an articulation only on a site of the prop that carries it",
        fix: "press a site of the prop whose articulation it drives",
      }, context.offset + base + schedule.entries[assignment.index]!.time);
    const prop: string = target.entity;
    let reader: IAutoMovieMotionHumanPropReader;
    try {
      reader = context.prop(prop);
    } catch {
      return refuseHumanMotion({
        kind: "affordance",
        axis: `${path}.props.contacts[${assignment.index}].drive`,
        value: prop,
        reason: `the performance has no prop ${prop}`,
        fix: "name the prop whose articulation the press drives",
      }, context.offset + base + schedule.entries[assignment.index]!.time);
    }
    const declared = reader.prop.affordances?.find(
      (item) => item.id === articulation,
    )?.travel;
    if (typeof declared !== "number")
      return refuseHumanMotion({
        kind: "affordance",
        axis: `${path}.props.contacts[${assignment.index}].drive`,
        value: articulation,
        reason: `${prop} declares no articulation ${articulation} with a travel`,
        fix: "name an articulation the prop declares with its travel",
      }, context.offset + base + schedule.entries[assignment.index]!.time);
    const key = `${prop}\u0000${articulation}`;
    let own = grouped.get(key);
    if (own === undefined) {
      own = {
        prop,
        articulation,
        rest: reader.state?.(context.offset)?.[articulation] ?? 0,
        declared,
        stops: new Map(),
      };
      grouped.set(key, own);
    }
    const entry = schedule.entries[assignment.index]!;
    for (const [time, depth] of [
      [base + entry.touch, 0],
      [base + entry.time, 1],
      [base + entry.lift, 1],
      [base + entry.rest, 0],
    ] as const) {
      const value = own.rest * (1 - depth) + own.declared * depth;
      const existing = own.stops.get(time);
      if (existing !== undefined && existing !== value)
        return refuseHumanMotion({
          kind: "parameter",
          axis: `${path}.props.contacts[${assignment.index}].drive`,
          value: articulation,
          reason: "two presses drive one articulation to different values at the same instant",
          fix: "separate their times or drive one articulation from one contact",
        }, context.offset + time);
      own.stops.set(time, value);
    }
  }
  const out: IAutoMovieMotionHumanPreparedDrive[] = [];
  for (const group of grouped.values()) {
    const keys: AutoMovieCoreMotionKeyCurve.IKey[] = [...group.stops.entries()]
      .sort((a, b) => a[0] - b[0])
      .map(([time, value]) => ({ type: "stop" as const, time, value }));
    out.push({
      prop: group.prop,
      articulation: group.articulation,
      travel: prepareHumanDriveCurve(keys),
    });
  }
  return { success: true, value: out };
}

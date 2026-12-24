import {
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryMath as MathOps,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryMotionSampling as Sampling,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone as Bone,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieCompilerFinding,
  IAutoMovieMotionFrameTarget,
  IAutoMovieResult,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

import { preparePairs } from "../audit/preparePairs";
import type { IHumanAction } from "../human-action/IHumanAction";
import { armReachRadius } from "../human-action/armReachRadius";
import { enteredLimbPole } from "../human-action/enteredLimbPole";
import { prepareLimbFit } from "../human-action/prepareLimbFit";
import { prepareRigidPath } from "../human-custody/prepareRigidPath";
import { digitChains } from "../human-hand/digitChains";
import { openPalmThumb } from "../human-hand/openPalmThumb";
import { prepareHeldAim } from "../human-held-reach/prepareHeldAim";
import { motionFailure } from "../motion/motionFailure";
import type { IArmSwivelKey } from "./IArmSwivelKey";
import type { IGoalContext } from "./IGoalContext";
import type { IGoalTrack } from "./IGoalTrack";
import type { IHandStage } from "./IHandStage";
import type { MeetingFrames } from "./MeetingFrames";
import { goalFrame } from "./goalFrame";
import { handSite } from "./handSite";
import { measureSwivelOffsetDegrees } from "./measureSwivelOffsetDegrees";
import { prepareHandStage } from "./prepareHandStage";
import { prepareTraceStage } from "./prepareTraceStage";
import { rotateSwivelPole } from "./rotateSwivelPole";
import { solveArmSwivelConstraint } from "./solveArmSwivelConstraint";
import { solveContactSpin } from "./solveContactSpin";

export function prepareReach(
  context: IGoalContext,
  meetings: MeetingFrames,
  row: Reader.IAction,
  props: Extract<IHumanAction.Part, { type: "reachArm" }>["props"],
  enteredWrist?: Frame,
  repeat?: Extract<IHumanAction.Part, { type: "of" }>["props"],
  partnerEntry?: number,
  aim?: Extract<IHumanAction.Part, { type: "aim" }>["props"],
): IAutoMovieResult<IReachTrack, IAutoMovieCompilerFinding, null> {
  const { performer, action } = row;
  const { side, elbow } = props;
  const [first, second] = props.stages;
  if (repeat && (first?.type !== "goal" || second || (repeat.stroke.type === "meeting"
      ? first.goal.target.type !== "meeting" || !first.touch : repeat.end !== first.end)))
    return motionFailure("motion.reach", "service", action, "one matching hand stroke",
      "The repeated stroke must occupy the complete hand goal.", [action, side]);
  // A stroke's setup names its frame and effector. With no hold between
  // them, approach the first point of the path directly.
  const setup = first?.type === "goal" && !first.end && !first.touch && !first.fixedWrist &&
    second?.type === "stroke" && (second.stroke.type === "trace" || second.stroke.type === "twist" ||
      second.stroke.type === "pivot") && first.start === second.start
    ? first : undefined;
  const stages = setup ? props.stages.slice(1) : props.stages;
  const hasRecourse = !!props.recourse?.length;
  const leanOnly = props.recourse?.length === 1 && props.recourse[0] === "lean";
  const lowerOnly = props.recourse?.length === 1 &&
    props.recourse[0] === "lower";
  if (props.beneath !== undefined || props.carrierRecourse?.length ||
      (props.shape &&
        props.shape !== "flat" &&
        props.shape !== "point" &&
        props.shape !== "fist") ||
      props.keep || props.rests?.length || props.brace ||
      (elbow && elbow.type !== "pole"))
    return motionFailure("motion.reach", "service", action, "a free arm on its entered pose",
      "The arm needs an additional posture, bend, hand or clearance solve.", [action, side]);
  const times = new Map(
    row.instants.map(({ name, filmSecond }) => [name, filmSecond]),
  );
  // The entered body stays on its base throughout an unassisted reach.
  // An upright cue is already satisfied, but must still name an instant.
  if (props.upright !== undefined && !times.has(props.upright))
    return motionFailure("motion.reach", "timing", props.upright, "a bound upright cue",
      "The return to the base has no declared instant.", [action, side, "upright"]);
  const start = props.start === undefined ? row.entry : times.get(props.start);
  const back = props.back === undefined ? undefined : times.get(props.back);
  if (!stages.length)
    return motionFailure("motion.reach", "range", action, "at least one reach stage",
      "The arm is missing a stage.", [action, side, "stages"]);
  if (start === undefined || (props.back !== undefined && back === undefined))
    return motionFailure("motion.reach", "timing", action, "stages on a bound reach clock",
      "The arm is missing a boundary instant.", [action, side]);
  const end = Math.min(back ?? row.interval.end, row.interval.end);
  const opening = stages[0]!;
  const effector = setup
    ? setup.goal.effector
    : opening.type === "goal"
      ? opening.goal.effector
      : opening.type === "stroke" && opening.stroke.type === "trace"
        ? opening.stroke.effector
        : opening.type === "trace"
          ? opening.effector
          : undefined;
  const held = effector?.type === "held" ? effector.prop : undefined;
  const prepared: IHandStage[] = [];
  const contacts: Reader.IContact[] = [];
  const released: Frame[] = [];
  const hand = Index[`${side}Hand`];
  const lower = Index[`${side}LowerArm`];
  function wristOf(actor: Reader.ISubject | undefined): Frame | undefined {
    const wrist = actor?.bones?.[hand];
    return actor &&
      wrist &&
      Rigid.prepareCompose(actor.root)(Rigid.bone(wrist));
  }
  function rest(instant: Reader.IInstant): Frame | undefined {
    return wristOf(context.base(performer, instant));
  }
  let traceBase: Reader.ISubject | undefined;
  let carry: Reader.ISubject | undefined;
  function elbowAt(
    owner: Reader.ISubject,
    instant: Reader.IInstant,
  ): Frame["position"] | undefined {
    const middle = owner.bones?.[lower];
    if (!middle) return undefined;
    if (elbow?.type === "pole") {
      const pole = goalFrame(context, elbow.target, instant, owner);
      return pole.success ? pole.value.position : undefined;
    }
    return enteredLimbPole(owner, `${side}Arm`) ??
      Rigid.preparePoint(owner.root)(middle.worldPosition);
  }
  let sharedSpin: number | undefined;
  const freedomStages = stages.filter((
    s,
  ): s is Extract<typeof s, { type: "goal" }> =>
    s.type === "goal" && !!s.goal.freedom &&
    ((s.goal.freedom.type === "sphere" && !s.goal.freedom.round) ||
      (s.goal.freedom.type === "slab" && !s.goal.freedom.of)));
  const freedomTouchStages = freedomStages.filter((s) => !!s.touch);
  const sharedCandidates = freedomTouchStages.length > 1
    ? freedomTouchStages
    : freedomStages;
  const requireCommonSpin = freedomTouchStages.length > 1;
  if (sharedCandidates.length > 1 && !repeat) {
    const checks: ((degrees: number) => number)[] = [];
    let from = -Infinity, to = Infinity, preferred = 0;
    for (const stage of sharedCandidates) {
      const t = times.get(stage.start);
      if (t === undefined || t > row.interval.end) continue;
      const stop = stage.end === undefined ? t : times.get(stage.end);
      if (stop === undefined || stop < t) continue;
      const bound = prepareHandStage(
        context,
        meetings,
        row,
        side,
        stage,
        t,
        Math.min(stop, row.interval.end),
        t,
        undefined,
        props.shape === "point",
        undefined,
        undefined,
        elbowAt,
        undefined,
        (lo, hi, bias, evaluate) => {
          from = Math.max(from, lo);
          to = Math.min(to, hi);
          if (!checks.length) preferred = bias;
          checks.push(evaluate);
        },
      );
      if (!bound.success) return bound;
    }
    if (checks.length) {
      const bias = Math.min(to, Math.max(from, preferred));
      sharedSpin = solveContactSpin(from, to, bias, (angle) =>
        checks.reduce((worst, check) => Math.max(worst, check(angle)), 0));
      if (sharedSpin === undefined && requireCommonSpin) {
        const biasViolation = checks.reduce(
          (worst, check) => Math.max(worst, check(bias)),
          0,
        );
        return motionFailure(
          "motion.reach",
          "range",
          side,
          "a common admitted rotation for the contact stages",
          "The hand cannot maintain the declared contact spin through the reach.",
          [action, side, "freedom"],
          {
            termination: "exhausted",
            witness: {
              task: `sharedContactSpin:${side}`,
              romExcessDegrees: biasViolation,
              measured: biasViolation,
              bound: 0,
              unit: "deg",
              signedSlack: -biasViolation,
            },
          },
        );
      }
    }
  }
  const approaches = new Map<number, (second: number) => Frame>();
  const departures: Frame[] = [];
  let departure = start;
  const upperIdx = Index[`${side}UpperArm`];
  const ankleIdx = Index[`${side}Foot`];
  function checkWristReach(
    wristPos: Frame["position"],
    instant: Reader.IInstant,
    margin: { type: "share"; share: number } | { type: "bend"; least: number } | undefined,
    ridesBody: boolean,
  ): IAutoMovieResult<null, IAutoMovieCompilerFinding, null> {
    const actor = context.base(performer, instant);
    const sh = actor?.bones?.[upperIdx];
    const el = actor?.bones?.[lower];
    const wr = actor?.bones?.[hand];
    if (!actor || !sh || !el || !wr) return { success: true, value: null };
    const a = V.distance(sh.worldPosition, el.worldPosition);
    const b = V.distance(el.worldPosition, wr.worldPosition);
    const maxReach = armReachRadius(a, b, margin);
    const world = Rigid.preparePoint(actor.root);
    const shWorld = world(sh.worldPosition);
    const dist = V.distance(shWorld, wristPos);
    if (dist <= maxReach + Film.FILM_REFINEMENT)
      return { success: true, value: null };
    // Even if body lowering is requested without lean, an upright crouch over
    // planted ankles lowers the shoulder vertically at most down to trunk
    // height above the ankle; a target riding the own shoulder never closes.
    if (!hasRecourse || leanOnly || ridesBody)
      return motionFailure("motion.reach", "reach", dist, `a wrist target within ${maxReach} metres of the shoulder`,
        "Even the extended arm cannot reach the target within its margin.", [action, side, "target"],
        {
          termination: "infeasible",
          witness: {
            filmSecond: instant.filmSecond,
            task: `armReach:${side}`,
            positionMetres: dist - maxReach,
            measured: dist,
            bound: maxReach,
            unit: "m",
            signedSlack: maxReach - dist,
          },
        });
    if (lowerOnly) {
      const hips = actor.bones?.[Index.hips];
      const ankle = actor.bones?.[ankleIdx];
      if (hips && ankle) {
        const trunkH = sh.worldPosition.y - hips.worldPosition.y;
        const minShY = world(ankle.worldPosition).y + trunkH;
        const horiz = Math.hypot(
          wristPos.x - shWorld.x,
          wristPos.z - shWorld.z,
        );
        const minDist = Math.hypot(horiz, Math.max(0, minShY - wristPos.y));
        if (minDist > maxReach + Film.FILM_REFINEMENT)
          return motionFailure("motion.reach", "reach", minDist, `a wrist target within ${maxReach} metres of the lowered shoulder`,
            "A vertical crouch alone cannot bring the arm to the target.", [action, side, "target"],
            {
              termination: "infeasible",
              witness: {
                filmSecond: instant.filmSecond,
                task: `armReachLower:${side}`,
                positionMetres: minDist - maxReach,
                measured: minDist,
                bound: maxReach,
                unit: "m",
                signedSlack: maxReach - minDist,
              },
            });
      }
    }
    return motionFailure(
      "motion.reach",
      "service",
      action,
      "a free arm on its entered pose",
      "The arm needs an additional posture, bend, hand or clearance solve.",
      [action, side],
    );
  }
  let previousSpin: number | undefined = sharedSpin;
  for (const [i, stage] of stages.entries()) {
    if (stage.type === "course") return motionFailure("motion.reach", "service", stage.type,
      "a held goal stage", "The requested continuous stroke or trace has no bound path.", [action, side, i]);
    const arrival = times.get(stage.start);
    const nextStage = stages[i + 1];
    const leave = stage.end ?? (stage.type === "goal" && (nextStage?.type === "goal" || (!nextStage && back !== undefined))
      ? stage.start : nextStage?.start);
    const stop = leave === undefined
      ? (back ?? row.interval.end)
      : times.get(leave);
    if (arrival === undefined || stop === undefined || arrival < departure || stop < arrival ||
        (back !== undefined && stop > back))
      return motionFailure("motion.reach", "range", stage.start, "ordered reach and hold instants",
        "A stage overlaps another stage or lies outside the reach.", [action, side, "stages"]);
    if (i > 0 && stages[i - 1]!.type === "goal" && stage.type === "goal" &&
        arrival === departure)
      return motionFailure("motion.reach", "range", stage.start, "distinct instants for consecutive goals",
        "Two goal stages cannot share an instant.", [action, side, "stages"]);
    if (stage.type === "goal" && stage.fixedWrist && arrival === start)
      return motionFailure("motion.reach", "range", stage.start, "a fixed contact after entry",
        "A fixed contact cannot replace the entry pose at the act's own start.", [action, side, "stages"]);
    let previous: Frame | undefined = i ? released[i - 1] : enteredWrist;
    if (stage.type !== "goal" && !traceBase) {
      const sampled = (context.traceEntry ?? context.base)(performer, {
        filmSecond: row.entry,
      });
      if (sampled && "success" in sampled) return sampled;
      if (!sampled) return motionFailure("motion.reach", "reference", performer,
        "the entered performer", "The trace has no measured opening pose.", [action, side, i]);
      traceBase = sampled;
      if (!i && start === row.entry && (!held || start === 0)) {
        if (held && !carry) carry = sampled;
        if (!previous) previous = wristOf(sampled);
      }
    }
    if (stage.type !== "goal" && !i && !previous && held) {
      const incoming = (context.traceEntry ?? context.base)(performer, {
        filmSecond: start,
        side: start > 0 ? "left" : "right",
      });
      if (incoming && "success" in incoming) return incoming;
      carry = incoming;
      previous = wristOf(incoming);
      if (!previous) return motionFailure("motion.reach", "reference", performer,
        "the incoming wrist", "The held trace has no measured entry.", [action, side, i]);
    }
    let bound = stage.type === "goal"
      ? prepareHandStage(
          context,
          meetings,
          row,
          side,
          stage,
          arrival,
          stop,
          departure,
          previous,
          props.shape === "point",
          repeat,
          undefined,
          elbowAt,
          sharedSpin,
          undefined,
          undefined,
          previousSpin,
        )
      : prepareTraceStage(
          context,
          meetings,
          row,
          side,
          stage,
          arrival,
          stop,
          departure,
          previous,
          props.shape === "point",
          traceBase!,
          i === 0 ? setup : undefined,
        );
    if (!bound.success) return bound;
    if (bound.value.solvedSpin !== undefined)
      previousSpin = bound.value.solvedSpin;
    if (aim) {
      if (stages.length !== 1 || stage.type !== "goal" || repeat || !back)
        return motionFailure("motion.aim", "service", action, "one held goal with a return",
          "The aim needs a single approach and release.", [action, side]);
      bound =
        prepareHeldAim(context, row, side, aim, stage, bound.value, start, back, times);
      if (!bound.success) return bound;
    }
    prepared.push(bound.value);
    if (i > 0 && arrival === departure && released[i - 1]) {
      const joinInstant: Reader.IInstant = {
        filmSecond: arrival,
        side: "right",
      };
      const joined = bound.value.independent
        ? bound.value.independent(joinInstant)
        : (() => {
            const actor = context.base(performer, joinInstant);
            return actor ? bound.value.wrist(joinInstant, actor) : undefined;
          })();
      if (joined && joined.success) {
        const prev = released[i - 1]!;
        if (!(V.distance(prev.position, joined.value.position) <= Film.FILM_SITE &&
            Q.angle(prev.rotation, joined.value.rotation) <= Film.FILM_SITE_ATTITUDE * Q.DEG2RAD))
          return motionFailure("motion.reach", "range", stage.start,
            "matching frames where adjacent stages share an instant",
            "Adjacent stages sharing an instant do not match in position and orientation.", [action, side, "stages"]);
      }
    }
    if (stage.type === "goal" && arrival <= end) {
      const gt = stage.goal.target;
      const ridesOwnBody = gt.type === "place" && (!gt.entity ||
        gt.entity === performer) ||
        (gt.type === "offset" && gt.of.type === "link" && (!gt.of.entity ||
          gt.of.entity === performer) &&
          stage.goal.track !== "frozen");
      const staticOrOwn = bound.value.independent !== undefined || gt.type === "world" || gt.type === "place" ||
        (gt.type === "offset" &&
          gt.of.type === "link" &&
          (!gt.of.entity ||
          gt.of.entity === performer));
      if (staticOrOwn) {
        const checkInstant: Reader.IInstant = { filmSecond: arrival };
        const sampled = bound.value.independent
          ? bound.value.independent(checkInstant)
          : (() => {
              const actor = context.base(performer, checkInstant);
              return actor ? bound.value.wrist(checkInstant, actor) : undefined;
            })();
        if (sampled && sampled.success) {
          const checked = checkWristReach(
            sampled.value.position,
            checkInstant,
            stage.goal.margin,
            ridesOwnBody,
          );
          if (!checked.success) return checked;
        }
      }
    } else if (
      stage.type === "stroke" &&
      stage.stroke.type === "between" &&
      arrival < stop &&
      arrival <= end
    ) {
      if (bound.value.independent !== undefined) {
        const peak = arrival + (stop - arrival) / (2 * stage.count);
        for (const sampleTime of [arrival, peak]) {
          const checkInstant: Reader.IInstant = { filmSecond: sampleTime };
          const sampled = bound.value.independent(checkInstant);
          if (sampled && sampled.success) {
            const checked = checkWristReach(
              sampled.value.position,
              checkInstant,
              undefined,
              false,
            );
            if (!checked.success) return checked;
          }
        }
      }
    }
    if (stage.type === "goal" && stage.touch && arrival <= end) {
      const { effector, target, offset } = stage.goal;
      if (effector.type === "hand" && effector.surface === "grip" && target.type === "site" &&
          target.entity && context.declarations.has(target.entity) && !offset && !target.along)
        contacts.push({
          performer, action, counterpart: target.entity, start: arrival, end: Math.min(stop, end),
          part: `${side}Hand`, kind: "grip",
          support: { kind: "prop", subject: target.entity, point: target.site, carries: false },
        });
    }
    if (stage.type === "goal" && stage.touch && stage.goal.target.type === "place" && stage.goal.target.name === "palmSection" &&
        arrival <= end) contacts.push({
      performer, action, counterpart: null, start: arrival, end: Math.min(stop, end),
      part: `${side}Hand`, kind: "bear", load: 0, region: side === "left" ? "palmLeft" : "palmRight",
      support: { kind: "person", subject: performer, type: "region", region: stage.goal.target.region },
    });
    if (arrival > departure && (departure < end ||
      (i === 0 &&
      start === end))) {
      let from: Frame | undefined = previous;
      if (!from) {
        const sampled = (context.traceEntry ?? context.base)(performer, {
          filmSecond: start,
          side: held && start > 0 ? "left" : "right",
        });
        if (sampled && "success" in sampled) return sampled;
        from = wristOf(sampled);
      }
      if (!from) return motionFailure("motion.reach", "reference", performer, "the wrist at departure",
        "The arm cannot approach without an entered wrist.", [action, side, i]);
      if (bound.value.fixed) {
        const path = prepareRigidPath([
          { time: departure, pose: from },
          { time: arrival, pose: bound.value.fixed },
        ]);
        if (!path) return motionFailure("motion.reach", "timing", action, "a positive approach interval",
          "The approach has no time to travel.", [action, side, i]);
        approaches.set(i, path);
      } else departures[i] = from;
    }
    if (stop < end && bound.value.fixed) released[i] = bound.value.fixed;
    else if (stop < end) {
      const instant: Reader.IInstant = arrival === stop
        ? { filmSecond: stop }
        : { filmSecond: stop, side: "left" };
      let last: ReturnType<IHandStage["wrist"]>;
      if (bound.value.independent) last = bound.value.independent(instant);
      else {
        const actor = context.base(performer, instant);
        if (!actor) return motionFailure("motion.reach", "reference", performer, "the base at release",
          "The arm cannot leave its site without a release pose.", [action, side, i]);
        last = bound.value.wrist(instant, actor);
      }
      if (!last.success) return last;
      released[i] = last.value;
    }
    departure = stop;
  }
  let withdraw: ((second: number) => Frame) | null = null;
  const last = prepared.length - 1;
  const release = prepared[last]!.end;
  if (back !== undefined && release < end) {
    const finish = rest({ filmSecond: back, side: "left" });
    if (!finish) return motionFailure("motion.reach", "reference", performer, "the wrist at rest",
      "The arm has no return pose.", [action, side]);
    withdraw =
      prepareRigidPath([{ time: release, pose: released[last]! }, { time: back, pose: finish }]);
    if (!withdraw) return motionFailure("motion.reach", "timing", action, "a positive withdrawal interval",
      "The arm has no time to return.", [action, side]);
  }
  // three.js 7817146 src/math/MathUtils.js:188-197 and Quaternion.js:709-760.
  // test/unit/src/math/MathUtils.tests.js:90-100 and Quaternion.tests.js:97-158.
  const { share } = Sampling.prepareMinimumJerk();
  function blend(a: Frame, b: Frame, fraction: number): Frame {
    const u = share(fraction);
    return {
      position: V.prepareLerp(a.position, b.position)(u),
      rotation: Q.prepareSlerp(a.rotation, b.rotation)(u),
    };
  }
  const target = opening.type === "goal" ? opening.goal.target : undefined;
  const local =
    target?.type === "proportional" && target.of.type === "link" &&
    (target.of.entity === undefined || target.of.entity === performer) &&
    !target.toward && !target.x?.from && !target.y?.from && !target.z?.from;
  const offer = opening.type === "goal" && !opening.touch && target?.type === "meeting" &&
    (!("at" in target.meeting) || target.meeting.at?.type === "world") &&
    prepared[0]!.start < release;
  // A world hold prescribes the palm only from arrival through release.
  // Interpolating the wrist in space before contact can force a straight
  // resting arm through an infeasible swivel despite valid endpoints.
  function absolute(frame: IAutoMovieMotionFrameTarget): boolean {
    return frame.type === "world" ||
      (frame.type === "offset" &&
      absolute(frame.of));
  }
  const aimed = props.shape === "flat" && target?.type === "aimed" &&
    absolute(target.at) && absolute(target.toward) && absolute(target.roll);
  const driven = opening.type === "goal" && opening.touch && effector?.type === "hand" &&
    target?.type === "site" && target.entity !== undefined && context.props.drives?.has(target.entity);
  const freeTip = opening.type === "goal" && !opening.touch && effector?.type === "hand" &&
    effector.surface === "indexTip" && target?.type === "site" && target.entity !== undefined &&
    context.declarations.get(target.entity)?.fixed;
  const world = opening.type === "goal" && !opening.touch && effector?.type === "hand" &&
    ((aimed && effector.surface === "palm") || (!props.shape && (
    (target?.type === "world" && (effector.surface ?? "palm") === "palm") ||
    (target?.type === "site" && target.entity !== undefined && effector.surface === "grip" &&
      context.declarations.get(target.entity)?.fixed && !context.props.drives?.has(target.entity)))));
  const keyed = !repeat && !enteredWrist && !held &&
    (elbow !== undefined || stages.length > 1) &&
    stages.every((stage) => stage.type === "goal" && stage.goal.effector.type === "hand" &&
      !(stage.goal.target.type === "site" && stage.goal.target.entity && stage.goal.target.entity !== performer)) &&
    prepared.every((stage, i) => stage.start > (i ? prepared[i - 1]!.end : start)) &&
    back === end && release < end;
  const selfHold = !repeat && (back === end ||
    (back === undefined &&
    release === end)) && effector?.type === "hand" && (
    (target?.type === "offset" && (target.of.type === "root" ||
      target.of.type === "link") &&
      (target.of.entity === undefined || target.of.entity === performer)) ||
    (target?.type === "site" &&
      (target.entity === undefined ||
      target.entity === performer)) ||
    (target?.type === "place" &&
      (target.entity === undefined ||
      target.entity === performer))
  );
  // Open the thumb away from the palm contact plane when a flat palm rests on
  // a body surface so the neutral thumb does not penetrate the contacted limb.
  const palmBodyContact = stages.length === 1 && opening.type === "goal" &&
    opening.goal.effector.type === "hand" && (opening.goal.effector.surface ??
      "palm") === "palm" &&
    (opening.goal.align ??
      (target?.type === "site" ? "contact" : "frame")) === "contact" &&
    !props.shape && (
      (target?.type === "site" &&
        (target.entity === undefined ||
        target.entity === performer ||
        context.actors.has(target.entity))) ||
      (target?.type === "place" &&
        (target.entity === undefined ||
        target.entity === performer))
    );
  const rig = context.rigs.get(performer);
  const clearedThumb = palmBodyContact && rig
    ? openPalmThumb(rig, side)
    : undefined;
  const thumbBones = clearedThumb
    ? new Set(clearedThumb.map((j) => j.bone))
    : undefined;
  const ready = prepared[0]!.start;
  const answering = repeat?.stroke.type === "between" && partnerEntry === ready &&
    opening.type === "goal" && opening.touch;
  // Extend the stated return half-stroke backwards from first contact.
  // Bending straight to contact can sweep an extended finger through
  // the target before arrival, even when every joint stays in range.
  const away = answering
    ? ready - (release - ready) / (2 * repeat.count)
    : ready;
  // The paired pump prescribes both wrists only while the palms meet.
  // Withdraw in joint space so a straight arm retains its terminal twist.
  const meetingHold = opening.type === "goal" && opening.touch && target?.type === "meeting" && !repeat &&
    prepared[0]!.fixed !== undefined;
  const clasp = repeat?.stroke.type === "meeting" || meetingHold;
  const surface = clasp &&
    effector?.type === "hand" &&
    rig?.sites.get(handSite(side, effector.surface))?.frame;
  // Bisect the directions away from the material normal and back to the
  // wrist so the thumbs separate while the fingertips leave the palm.
  const retreat = surface && V.addScaled(surface.position,
    Q.rotateVector(surface.rotation, { x: 0, y: 1, z: 0 }), V.length(surface.position));
  const roundTrip = opening.type === "stroke" && opening.stroke.type === "between" &&
    opening.stroke.from.effector.type === "hand" && prepared[0]!.independent !== undefined;
  const free = stages.length === 1 && !enteredWrist && !held && start < away &&
    (selfHold ||
      (!elbow &&
        (answering ||
        clasp ||
        (!repeat &&
        (local ||
        offer ||
        world ||
        freeTip ||
        driven ||
        roundTrip))) &&
        back === end &&
        release < end));
  const aimedHeld = !!aim && stages.length === 1 && !elbow && !enteredWrist && held !== undefined &&
    start < away && back === end && release < end;
  // Outside a single trace stroke the tool leaves and returns to the
  // measured carry. Its path within the stroke remains fully constrained.
  const returning = carry && (setup ||
    opening.type === "trace") && !elbow && stages.length === 1 &&
    (back === end ||
      release === end) && start < prepared[0]!.start && release <= end;
  const spatialApproach = !(free ||
    aimedHeld ||
    keyed ||
    returning) &&
    start < ready;
  // With no explicit pole, solve one shared 1D swivel offset phi on S^1 about
  // the shoulder-to-wrist chord across all decisive contact/stroke extrema
  // (ozz-animation@744eb9d ik_two_bone_job.cc:231-279 + projected LM).
  let swivelDegrees = 0;
  let stageSwivels: number[] | undefined;
  let approachBow: { readonly normal: Frame["position"]; readonly distance: number } | undefined;
  if (rig?.skeleton && rig.resolve) {
    const actor = context.base(performer, { filmSecond: ready });
    const stage0 = prepared[0]!;
    const wristRes = actor?.bones
      ? stage0.independent
        ? stage0.independent({ filmSecond: ready })
        : stage0.wrist({ filmSecond: ready }, actor)
      : undefined;
    if (actor?.bones && wristRes?.success) {
      const basePose = actor.motion?.pose ??
        { skeleton: rig.skeleton.id, root: null, joints: [] };
      const prePose = clearedThumb && thumbBones
        ? {
            ...basePose,
            joints: [
              ...basePose.joints.filter((j) => !thumbBones.has(j.bone)),
              ...clearedThumb,
            ],
          }
        : basePose;
      const preBones = clearedThumb ? rig.resolve(prePose) : actor.bones;
      // Include counterpart partner body geometry on meetings so self and
      // partner arm clearance are solved under one constraint law.
      const meetingPartnerId = target?.type === "meeting"
        ? target.meeting.roles.find((r) => r.subject !== performer)?.subject
        : target?.type === "site" && target.entity && target.entity !== performer && context.actors.has(target.entity)
          ? target.entity
          : undefined;
      function counterpartAt(
        instant: Reader.IInstant,
      ): IArmSwivelKey["counterpart"] {
        if (!meetingPartnerId) return undefined;
        const partnerRig = context.rigs.get(meetingPartnerId);
        const partnerGeo = partnerRig?.geometry ??
          partnerRig?.segments ??
          partnerRig?.profile;
        const partnerActor = partnerGeo
          ? context.base(meetingPartnerId, instant)
          : undefined;
        if (!partnerGeo || !partnerActor?.bones) return undefined;
        const toWorld = Rigid.prepareCompose(partnerActor.root);
        const frames = new Map<string, Frame>();
        for (const seg of partnerGeo.segments) {
          const b = partnerActor.bones[Index[seg.bone as Bone]];
          if (b) frames.set(seg.bone, toWorld(Rigid.bone(b)));
        }
        return { geometry: partnerGeo, frames };
      }

      const swivelKeys: IArmSwivelKey[] = [];
      if (spatialApproach && !held) {
        const startActor = context.base(performer, { filmSecond: start });
        const startPose = approaches.get(0)?.(start) ?? departures[0];
        if (startActor?.bones && startPose) {
          swivelKeys.push({
            instant: { filmSecond: start },
            owner: startActor,
            wrist: () => ({ success: true, value: startPose }),
            contact: stage0.contact,
            limits: stage0.limits,
            counterpart: counterpartAt({ filmSecond: start }),
          });
        }
      }
      const addStageKey = (
        stage: IHandStage,
        instant: Reader.IInstant,
      ): IAutoMovieResult<null, IAutoMovieCompilerFinding, null> => {
        const stActor = context.base(performer, instant) ?? actor;
        if (!stActor?.bones) return { success: true, value: null };
        const sample = stage.independent
          ? stage.independent(instant)
          : stage.wrist(instant, stActor);
        if (!sample.success) return sample;
        const stBasePose = stActor.motion?.pose ??
          { skeleton: rig.skeleton!.id, root: null, joints: [] };
        const stBaseOverride = clearedThumb
          ? {
              pose: {
                ...stBasePose,
                joints: [
                  ...stBasePose.joints.filter((j) => !thumbBones!.has(j.bone)),
                  ...clearedThumb,
                ],
              },
              bones: stActor === actor
                ? preBones
                : rig.resolve!({
                    ...stBasePose,
                    joints: [
                      ...stBasePose.joints.filter((j) => !thumbBones!.has(j.bone)),
                      ...clearedThumb,
                    ],
                  }),
            }
          : undefined;
        swivelKeys.push({
          instant,
          owner: stActor,
          wrist: () => ({ success: true, value: sample.value }),
          contact: stage.contact,
          limits: stage.limits,
          base: stBaseOverride,
          counterpart: counterpartAt(instant),
        });
        return { success: true, value: null };
      };
      for (const stage of prepared) {
        if (stage.decisive?.length) {
          const seen = new Set<number>();
          for (const t of stage.decisive) {
            if (seen.has(t)) continue;
            seen.add(t);
            const sideOpt = t === stage.end && stage.end > stage.start
              ? "left" as const
              : undefined;
            const res = addStageKey(
              stage,
              sideOpt ? { filmSecond: t, side: sideOpt } : { filmSecond: t },
            );
            if (!res.success) return res;
          }
        } else {
          const startRes = addStageKey(stage, { filmSecond: stage.start });
          if (!startRes.success) return startRes;
          if (stage.end > stage.start && !stage.fixed) {
            const midRes = addStageKey(stage, {
              filmSecond: (stage.start + stage.end) / 2,
            });
            if (!midRes.success) return midRes;
            const endRes = addStageKey(stage, {
              filmSecond: stage.end,
              side: "left",
            });
            if (!endRes.success) return endRes;
          }
        }
      }
      if (repeat?.stroke.type === "meeting") {
        const stop = times.get(repeat.end)!;
        const peakRes = addStageKey(stage0, {
          filmSecond: ready + (stop - ready) / (2 * repeat.count),
        });
        if (!peakRes.success) return peakRes;
      }
      const selfContactBones: string[] = [];
      for (const stage of stages) {
        if (stage.type !== "goal") continue;
        const st = stage.goal.target;
        if (st.type === "site" && (!st.entity || st.entity === performer)) {
          const bone = rig.sites.get(st.site)?.bone;
          if (bone && !selfContactBones.includes(bone))
            selfContactBones.push(bone);
        }
      }
      const poleAnchor = elbow?.type === "pole"
        ? (instant: Reader.IInstant, poleOwner: Reader.ISubject) => {
            const p = goalFrame(context, elbow.target, instant, poleOwner);
            return p.success
              ? { success: true as const, value: p.value.position }
              : p;
          }
        : undefined;
      const solved = solveArmSwivelConstraint({
        rig,
        row,
        side,
        keys: swivelKeys,
        ...(poleAnchor ? { poleAnchor } : {}),
        ...(selfContactBones.length ? { contactBones: selfContactBones } : {}),
      });
      if (solved.success) {
        swivelDegrees = solved.value.swivelDegrees;
      } else if (prepared.length >= 2) {
        // When distinct stages (e.g. side hang -> behind-the-back clasp) cannot
        // share one constant swivel, solve each stage's swivel independently and
        // blend smoothly on S^1 between consecutive stages.
        const perStage: number[] = [];
        let anyNonZero = false;
        for (let si = 0; si < prepared.length; ++si) {
          const st = prepared[si]!;
          const stKeys: IArmSwivelKey[] = [];
          const pushSt = (inst: Reader.IInstant): void => {
            const stActor = context.base(performer, inst) ?? actor;
            if (!stActor?.bones) return;
            const sample = st.independent
              ? st.independent(inst)
              : st.wrist(inst, stActor);
            if (!sample.success) return;
            stKeys.push({
              instant: inst,
              owner: stActor,
              wrist: () => ({ success: true, value: sample.value }),
              contact: st.contact,
              limits: st.limits,
              counterpart: counterpartAt(inst),
            });
          };
          pushSt({ filmSecond: st.start });
          if (st.end > st.start && !st.fixed) {
            pushSt({ filmSecond: (st.start + st.end) / 2 });
            pushSt({ filmSecond: st.end, side: "left" });
          }
          const stStage = stages[si];
          const stTarget = stStage?.type === "goal"
            ? stStage.goal.target
            : undefined;
          const stBone = stTarget?.type === "site" && (!stTarget.entity || stTarget.entity === performer)
            ? rig.sites.get(stTarget.site)?.bone
            : undefined;
          const stSolved = stKeys.length
            ? solveArmSwivelConstraint({
                rig,
                row,
                side,
                keys: stKeys,
                ...(stBone ? { contactBone: stBone } : {}),
              })
            : undefined;
          const deg = stSolved?.success ? stSolved.value.swivelDegrees : 0;
          if (deg !== 0) anyNonZero = true;
          perStage.push(deg);
        }
        if (anyNonZero) stageSwivels = perStage;
      }
      // When a spatial approach sweeps toward a partner body site (e.g. a palm
      // bearing on a partner's waist), bow the approach outward along the
      // site's outward normal via sin^2(pi*tau) if the straight chord grazes
      // the partner's torso/hips.
      if (
        spatialApproach &&
        meetingPartnerId &&
        target?.type === "site" &&
        departures[0]
      ) {
        const selfGeo = rig.geometry ?? rig.segments ?? rig.profile;
        const midInstant: Reader.IInstant = { filmSecond: (start + ready) / 2 };
        const partnerMid = counterpartAt(midInstant);
        const siteRes = goalFrame(
          context,
          target,
          { filmSecond: ready },
          actor,
        );
        const fit = rig.human ? prepareLimbFit(rig, `${side}Arm`) : null;
        if (selfGeo && partnerMid && siteRes.success && fit) {
          const armBoneSet = new Set<string>([
            `${side}UpperArm`,
            `${side}LowerArm`,
            `${side}Hand`,
            ...Object.values(digitChains(side)).flat(),
          ]);
          const armSegments = selfGeo.segments.filter((s) =>
            armBoneSet.has(s.bone),
          );
          const partnerPairs = preparePairs(
            { ...selfGeo, segments: armSegments },
            partnerMid.geometry,
          );
          const outNormal = Q.rotateVector(siteRes.value.rotation, {
            x: 0,
            y: 1,
            z: 0,
          });
          const awayVec = V.subtract(
            departures[0]!.position,
            siteRes.value.position,
          );
          const awayHorizontal = { x: awayVec.x, y: 0, z: awayVec.z };
          const toActor = V.length(awayHorizontal) > 1e-4
            ? V.normalize(awayHorizontal)
            : undefined;
          const dirs: Frame["position"][] = [outNormal];
          if (toActor) {
            const diag = V.add(outNormal, toActor);
            if (V.length(diag) > 1e-4) dirs.push(V.normalize(diag));
            dirs.push(toActor);
          }
          const clearanceLimit = Film.FILM_SELF - Film.FILM_REFINEMENT;
          const taus = [0.25, 0.4, 0.5, 0.6, 0.75];
          const midSamples = taus.map((tau) => {
            const t = start + (ready - start) * tau;
            const inst: Reader.IInstant = { filmSecond: t };
            const act = context.base(performer, inst) ?? actor;
            const targetSample = stage0.wrist(inst, act);
            const partnerAtT = counterpartAt(inst) ?? partnerMid;
            return { tau, act, targetSample, partnerAtT };
          });
          const clearAtBow = (
            dir: Frame["position"],
            bowDist: number,
          ): boolean => {
            for (const { tau, act, targetSample, partnerAtT } of midSamples) {
              if (!act.bones || !targetSample.success) continue;
              const s = Math.sin(Math.PI * tau);
              const basePose = blend(departures[0]!, targetSample.value, tau);
              const bowedPos = bowDist > 0
                ? V.addScaled(basePose.position, dir, bowDist * s * s)
                : basePose.position;
              const bend = rotateSwivelPole(act, side, bowedPos, swivelDegrees)
                ?? Rigid.preparePoint(act.root)(act.bones[lower]!.worldPosition);
              const rawPose = act.motion?.pose ??
                { skeleton: rig.skeleton!.id, root: null, joints: [] };
              const fitted = fit(
                act.root,
                rawPose,
                act.bones,
                {
                  point: bowedPos,
                  rotation: basePose.rotation,
                  bend,
                  reach: "exact",
                },
                action,
              );
              if (!fitted.success) return false;
              const toWorld = Rigid.prepareCompose(act.root);
              const armFrames = new Map<string, Frame>();
              for (const seg of armSegments) {
                const b = fitted.value.bones[Index[seg.bone as Bone]];
                if (b) armFrames.set(seg.bone, toWorld(Rigid.bone(b)));
              }
              if (
                (partnerPairs(armFrames, partnerAtT.frames)?.depth ??
                0) >
                clearanceLimit
              )
                return false;
            }
            return true;
          };
          if (!clearAtBow(outNormal, 0)) {
            outer: for (const dist of [0.06, 0.1, 0.14, 0.18, 0.22, 0.26]) {
              for (const dir of dirs) {
                if (clearAtBow(dir, dist)) {
                  approachBow = { normal: dir, distance: dist };
                  break outer;
                }
              }
            }
          }
        }
      }
    }
  }
  const passage = prepared[0]!.passage;
  let enter = away, leave = release;
  if (passage) {
    const from = departures[0];
    if (!from || !returning) return motionFailure("motion.reach", "service", action, "an independent held stroke",
      "The opening requires a measured approach.", [action, side]);
    const distance = V.distance(passage.above.position, passage.edge.position);
    const share = distance /
      (distance +
      V.distance(from.position, passage.above.position));
    enter -= (away - start) * share;
    leave += (end - release) * share;
  }
  const hasHeld = held !== undefined;
  const enteredElbow = (() => {
    if (!hasHeld || start <= 0 || !context.traceEntry) return undefined;
    const prev = context.traceEntry(performer, { filmSecond: start, side: "left" });
    if (!prev || "success" in prev || !prev.bones?.[lower]) return undefined;
    return Rigid.preparePoint(prev.root)(prev.bones[lower]!.worldPosition);
  })();
  return { success: true, value: {
    performer, action, held, limb: `${side}Arm`, start, end, contacts,
    freeArm: free || aimedHeld || keyed || returning ? { arrival: enter, release: leave, clasp, fixed: !keyed && !aimedHeld && (offer || world || meetingHold),
      digits: thumbBones,
      stages: keyed ? prepared : undefined,
      base: (instant) => returning && (instant.filmSecond === start || instant.filmSecond === end)
        ? carry : context.base(performer, instant) } : undefined,
    at(instant, owner) {
      const t = instant.filmSecond;
      if (t < start || t > end) return { success: true, value: null };
      const wrist = owner.bones?.[hand];
      const middle = owner.bones?.[lower];
      if (!wrist || !middle) return motionFailure("motion.reach", "reference", performer,
        "an entered wrist and elbow", "The arm has no posed base.", [action, side]);
      let pose: Frame;
      let held: IHandStage | undefined;
      // Drake a09e1934 common/trajectories/piecewise_trajectory.cc:54-82 and
      // test/piecewise_trajectory_test.cc:53-80. A left limit owns the preceding span.
      let low = 0;
      let high = prepared.length;
      while (low < high) {
        const mid = Math.floor((low + high) / 2);
        const stage = prepared[mid]!;
        if (t > stage.end || (t === stage.end && instant.side !== "left" &&
            t !== stage.start && prepared[mid + 1]?.start === t)) low = mid + 1;
        else high = mid;
      }
      const i = low;
      const path = approaches.get(i);
      // Keep the material axes aligned for the spatial half of the trip.
      if (passage && (t < away || t > release)) {
        pose = t < away ? blend(passage.above, passage.edge, Math.max(0, (t - enter) / (away - enter)))
          : blend(passage.edge, passage.above, Math.min(1, (t - release) / (leave - release)));
      } else if (free && retreat && ((t < ready && t >= start + (ready - start) / 2) ||
          (t > release && t <= end + (release - end) / 2))) {
        const joined = prepared[0]!.wrist(t < ready ? { filmSecond: ready }
          : { filmSecond: release, side: "left" }, owner);
        if (!joined.success) return joined;
        const { position, rotation } = joined.value;
        const fraction = t < ready ? (ready - t) / (ready - start) : (t - release) / (end - release);
        pose = { rotation, position: V.addScaled(position, Q.rotateVector(rotation, retreat), -share(2 * fraction)) };
      } else if (i === prepared.length)
        pose = withdraw ? withdraw(t) : released[last]!;
      else if (path && t < prepared[i]!.start) {
        pose = path(t);
        if (i === 0 && approachBow && ready > start) {
          const tau = Math.max(0, Math.min(1, (t - start) / (ready - start)));
          const s = Math.sin(Math.PI * tau);
          pose = { ...pose, position: V.addScaled(pose.position, approachBow.normal, approachBow.distance * s * s) };
        }
      } else if (t === prepared[i]!.end && released[i]) {
        // A cut on the carrier after release must not move the departing hand.
        pose = released[i]!;
        held = prepared[i];
      } else {
        const stage = prepared[i]!;
        const returningStroke = free && answering && t >= away && t < ready;
        const target = stage.wrist(instant, owner, returningStroke);
        if (!target.success) return target;
        if (returningStroke) pose = target.value;
        else if (t < stage.start) {
          const from = i ? prepared[i - 1]!.end : start;
          const tau = (t - from) / (stage.start - from);
          pose = blend(departures[i]!, target.value, tau);
          if (i === 0 && approachBow) {
            const s = Math.sin(Math.PI * tau);
            pose = { ...pose, position: V.addScaled(pose.position, approachBow.normal, approachBow.distance * s * s) };
          }
        } else {
          pose = target.value;
          held = stage;
        }
      }
      let activeSwivel = swivelDegrees;
      if (stageSwivels) {
        if (i === 0) {
          activeSwivel = stageSwivels[0]!;
        } else if (i < prepared.length) {
          const prevDeg = stageSwivels[i - 1]!;
          const nextDeg = stageSwivels[i]!;
          const prevEnd = prepared[i - 1]!.end;
          const nextStart = prepared[i]!.start;
          if (t < nextStart && nextStart > prevEnd) {
            const u = share(Math.max(0, (t - prevEnd) / (nextStart - prevEnd)));
            activeSwivel = prevDeg + MathOps.shortestDegrees(nextDeg - prevDeg) * u;
          } else {
            activeSwivel = nextDeg;
          }
        } else {
          activeSwivel = stageSwivels[stageSwivels.length - 1]!;
        }
      }
      if (hasHeld && ready > start && t < ready) {
        const startSwivel = enteredElbow
          ? measureSwivelOffsetDegrees(owner, side, pose.position, enteredElbow)
          : (spatialApproach && swivelDegrees !== 0 ? 0 : undefined);
        if (startSwivel !== undefined) {
          const u = share(Math.max(0, (t - start) / (ready - start)));
          activeSwivel = startSwivel + MathOps.shortestDegrees(swivelDegrees - startSwivel) * u;
        }
      }
      let anchorPole: Frame["position"] | undefined;
      if (elbow) {
        const pole = goalFrame(context, elbow.target, instant, owner);
        if (!pole.success) return pole;
        anchorPole = pole.value.position;
      }
      const bend = rotateSwivelPole(owner, side, pose.position, activeSwivel, anchorPole)
        ?? anchorPole
        ?? Rigid.preparePoint(owner.root)(middle.worldPosition);
      let fitted: { pose: NonNullable<Reader.ISubject["motion"]>["pose"]; bones: NonNullable<Reader.ISubject["bones"]> } | undefined;
      if (
        clearedThumb && thumbBones && rig?.resolve && rig.skeleton && t > start
      ) {
        const basePose = owner.motion?.pose ?? { skeleton: rig.skeleton.id, root: null, joints: [] };
        const alpha = t >= ready || ready <= start ? 1 : share((t - start) / (ready - start));
        const ramped = alpha >= 1 ? clearedThumb : clearedThumb.map((
          targetJoint,
        ) => {
          const prev = basePose.joints.find((j) => j.bone === targetJoint.bone);
          const f0 = prev?.flexion ?? 0, a0 = prev?.abduction ?? 0, tw0 = prev?.twist ?? 0;
          return {
            bone: targetJoint.bone,
            flexion: f0 + ((targetJoint.flexion ?? 0) - f0) * alpha,
            abduction: a0 + ((targetJoint.abduction ?? 0) - a0) * alpha,
            twist: tw0 + ((targetJoint.twist ?? 0) - tw0) * alpha,
          };
        });
        const joints = [...basePose.joints.filter((j) => !thumbBones.has(j.bone)), ...ramped];
        const nextPose = { ...basePose, joints };
        fitted = { pose: nextPose, bones: rig.resolve(nextPose) };
      }
      return { success: true, value: {
        point: pose.position, rotation: pose.rotation, bend, reach: "exact",
        ...(fitted ? { fitted } : {}),
        ...(held ? { contact: held.contact, limits: held.limits, touch: held.touch } : {}),
      } };
    },
  } };
}

interface IReachTrack extends IGoalTrack {
  readonly contacts: readonly Reader.IContact[];
}

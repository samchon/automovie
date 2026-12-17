import {
  AutoMovieCoreMotionSampling,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieMotionError,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanAidWalk,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanMountRider,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanSupport,
  IAutoMovieQuaternion,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IFixedHumanHandover } from "../../action-preparation/IFixedHumanHandover";
import { prepareFixedHumanPlan } from "../../action-preparation/prepareFixedHumanPlan";
import { readHumanValidation } from "../../human-refusal-diagnostics/readHumanValidation";
import { prepareStandPosture } from "../../locomotion/prepareStandPosture";
import { standQuietKey } from "../../locomotion/standQuietKey";
import { UP } from "../../reference-frames/UP";
import { prepareHumanMountRiderHold } from "../../rider-placement/mount-transfers/prepareHumanMountRiderHold";
import { planSupport } from "../../support-contacts/planSupport";
import { prepareSupportContactOnFloors } from "../../support-contacts/prepareSupportContactOnFloors";
import { FLOOR } from "./HumanAidWalk-operations/FLOOR";
import type { IAdvance } from "./HumanAidWalk-operations/IAdvance";
import type { ITrajectory } from "./HumanAidWalk-operations/ITrajectory";
import { foot } from "./HumanAidWalk-operations/foot";
import { prepareFrameAt } from "./HumanAidWalk-operations/prepareFrameAt";
import { refuse } from "./HumanAidWalk-operations/refuse";
import { trajectory } from "./HumanAidWalk-operations/trajectory";
import type { IAdvancePause } from "./IAdvancePause";
import type { IHumanAidWalkGripHand } from "./IHumanAidWalkGripHand";
import type { IHumanAidWalkGripStation } from "./IHumanAidWalkGripStation";
import type { IHumanAidWalkStepsSteps } from "./IHumanAidWalkStepsSteps";
import { humanAidWalkGripFit } from "./humanAidWalkGripFit";
import { prepareHumanAidWalkCuff } from "./prepareHumanAidWalkCuff";
import { prepareHumanAidWalkGripContacts } from "./prepareHumanAidWalkGripContacts";
import { prepareHumanAidWalkGripTarget } from "./prepareHumanAidWalkGripTarget";
import { prepareHumanAidWalkLean } from "./prepareHumanAidWalkLean";
import { prepareHumanAidWalkSteps } from "./prepareHumanAidWalkSteps";
import { prepareHumanAidWalkStepsLand } from "./prepareHumanAidWalkStepsLand";

/**
 * A floor-aid gait with an explicit prop curve and body fitting on the same
 * clock.
 *
 * A walker advances while both feet support the actor. A cane or crutch
 * advances during the opposite foot's swing. A braced station waits on both
 * feet for the aid to plant and settle, then carries an authored share of
 * weight on the fixed aid during both steps. The parked aid stays fixed. The
 * screen orders are based on measured aid and foot contacts in [Thies et
 * al.](https://pmc.ncbi.nlm.nih.gov/articles/PMC7057469/) and [Kang et
 * al.](https://pmc.ncbi.nlm.nih.gov/articles/PMC7506684/).
 *
 * Each station's `seconds` is the author's, so the speed is its distance over
 * them; no natural value is defined (provisional, missing a study of aided
 * walking speed): choose 0.6 m/s or slower for a frail walker (Studenski et al.
 * 2011, the speed below which an older adult is frail). For a fitted forearm
 * cuff, measure the opening before staging the prop. Other tracks retain
 * their quarter-station entry.
 *
 * The stations' seconds and the aid's track are the author's at every skill.
 * Within a cane or crutch station a novice stands on both feet while the aid
 * leads before stepping, a skilled user steps with the aid, and the seed
 * varies how the two steps share the station. With every aid, where each foot
 * lands about its mark scatters by skill and seed (`humanAidWalkSteps`).
 */
export const HumanAidWalk: IAutoMovieMotionHumanAidWalk.ILaw = {
  name: "aidWalk",
  interrupts: {},

  // Stage the aid through the normal rigid prop track callback.
  track: (
    start: IAutoMovieRigidTransform,
    params: IAutoMovieMotionHumanAidWalk,
    offset: number = 0,
    entry?: IAutoMovieMotionHumanAidWalk.IEntry,
  ): IAutoMovieResult<IAutoMovieMotionHumanAidWalk.Track, IAutoMovieMotionError, IAutoMovieMotionHumanAidWalk.Track | null> => {
    let opening: number | undefined;
    if (
      params.kind === "crutch" && entry !== undefined && params.stations.length > 0
    ) {
      const sites = entry.model.affordances ?? [];
      const cuff = sites.find((a) => a.id === "cuff" && a.kind === "circular-aperture");
      const grip = sites.find((a) => a.id === "grip" && a.kind === "handle");
      if (cuff && grip) {
        const standing = prepareStandPosture(entry.body)(entry.at, entry.yaw);
        opening = prepareHumanAidWalkCuff(
          entry.body, params.hand ?? "right", grip, cuff, entry.model.shapes?.() ?? [],
          { body: standing, frame: start },
        );
        if (opening === undefined)
          return refuse("cuff", params.prop, "no standing insertion clears the grip and cuff");
      }
    }
    const prepared: ReturnType<typeof trajectory> = trajectory(start, params, opening);
    if (!prepared.success && prepared.value === null)
      return { ...prepared, value: null };
    const { moves }: ITrajectory = prepared.value!;
    const frameAt: (t: number) => IAutoMovieRigidTransform = prepareFrameAt(
      moves,
      start,
    );
    return {
      ...prepared,
      value: Object.assign(
        (t: number): IAutoMovieRigidTransform => frameAt(t - offset),
        opening === undefined ? {} : { aidReady: opening },
      ),
    };
  },
  plan: (
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanAidWalk>,
  ): IAutoMovieResult<IAutoMovieMotionHumanActionPlan, IAutoMovieMotionError, IAutoMovieMotionHumanActionPlan | null> => {
    const { params, body }: typeof context = context;
    const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
    const prop: ReturnType<typeof context.prop> = context.prop(params.prop);
    const placed = (t: number): IAutoMovieRigidTransform =>
      prop.frame(context.offset + t);
    const start: IAutoMovieRigidTransform = placed(0);
    const affordances: readonly IAutoMovieAffordance[] =
      prop.prop.affordances ?? [];
    const tip: IAutoMovieAffordance | undefined = affordances.find(
      (affordance: IAutoMovieAffordance): boolean =>
        affordance.id === "tip" && affordance.kind === "surface",
    );
    if (tip === undefined)
      return refuse("prop", params.prop, "the placed aid has no floor tip");
    const footOffset: IAutoMovieVector3 =
      AutoMovieCoreQuaternion.rotateVector(
        start.rotation,
        tip.frame.translation,
      );
    if (Math.abs(start.position.y + footOffset.y) > FLOOR)
      return refuse("prop", params.prop, "the aid does not start on its floor");
    const walker: boolean = params.kind === "walker";
    const side: AutoMovieHumanSide =
      params.kind === "walker" ? "left" : (params.hand ?? "right");
    const lead: AutoMovieHumanSide = walker
      ? "left"
      : side === "left"
        ? "right"
        : "left";
    const trail: AutoMovieHumanSide = lead === "left" ? "right" : "left";
    const sides: readonly AutoMovieHumanSide[] = walker
      ? ["left", "right"]
      : [side];
    const prepared: ReturnType<typeof trajectory> = trajectory(start, params, prop.prop.motion?.aidReady);
    if (!prepared.success && prepared.value === null)
      return { ...prepared, value: null };
    const { ready, moves }: ITrajectory = prepared.value!;
    const frameAt: (t: number) => IAutoMovieRigidTransform = prepareFrameAt(
      moves,
      start,
    );
    const initial: readonly IAutoMovieVector3[] = prepareSupportContactOnFloors(
      body,
      [`${lead}Foot`, `${trail}Foot`],
    )(entry);
    // The feet turn with the aid about the entry station, or about their own
    // midpoint when the walk gives none.
    const center: IAutoMovieVector3 =
      params.origin ??
      AutoMovieCoreVector3.prepareLerp(initial[0]!, initial[1]!)(0.5);
    const about: (angleDeg: number) => IAutoMovieQuaternion =
      AutoMovieCoreQuaternion.prepareAxisAngle(UP);
    const prefer: IAutoMovieMotionHumanSupport.IStance["prefer"] =
      standQuietKey(body);
    const stepsAt: ReturnType<typeof prepareHumanAidWalkSteps> =
      prepareHumanAidWalkSteps(context, walker);
    const land: ReturnType<typeof prepareHumanAidWalkStepsLand> =
      prepareHumanAidWalkStepsLand(context);
    let leadAt: IAutoMovieVector3 = initial[0]!;
    let trailAt: IAutoMovieVector3 = initial[1]!;
    let leading: IAutoMovieMotionHumanSupport.IContact = foot(lead, leadAt);
    let trailing: IAutoMovieMotionHumanSupport.IContact = foot(trail, trailAt);
    const stances: IAutoMovieMotionHumanSupport.IStance[] = [
      {
        contacts: [leading, trailing],
        duration: ready,
        event: "aidReady",
        prefer,
      },
    ];
    const pauseStances: [station: number, stance: number][] = [];
    let turn: number = 0;
    for (const [index, move] of moves.entries()) {
      const station: IAutoMovieMotionHumanAidWalk.IStation = params.stations[index]!;
      const heading: number = station.turn ?? 0;
      const next: IAutoMovieVector3 = AutoMovieCoreVector3.add(center, {
        x: station.x,
        y: 0,
        z: station.z,
      });
      const rotation: IAutoMovieQuaternion = about(heading);
      // The station's authored seconds split by skill and seed between both
      // feet, the lead step and the trailing step, each step landing with
      // its endpoint scatter (`humanAidWalkSteps`).
      const steps: IHumanAidWalkStepsSteps = move.brace === undefined
        ? stepsAt(index, station.duration)
        : {
            settle: move.brace.start - move.start,
            lead: move.brace.lead,
            trail: move.brace.end - move.brace.start - move.brace.lead,
          };
      if (steps.settle > 0)
        stances.push({
          contacts: [leading, trailing],
          duration: steps.settle,
          turn,
          prefer,
        });
      leadAt = land(
        index,
        lead,
        leadAt,
        AutoMovieCoreVector3.add(
          next,
          AutoMovieCoreQuaternion.rotateVector(
            rotation,
            AutoMovieCoreVector3.subtract(initial[0]!, center),
          ),
        ),
        steps.lead,
      );
      leading = foot(lead, leadAt);
      stances.push({
        contacts: [leading, trailing],
        duration: steps.lead,
        turn: heading,
        prefer,
      });
      trailAt = land(
        index,
        trail,
        trailAt,
        AutoMovieCoreVector3.add(
          next,
          AutoMovieCoreQuaternion.rotateVector(
            rotation,
            AutoMovieCoreVector3.subtract(initial[1]!, center),
          ),
        ),
        steps.trail,
      );
      trailing = foot(trail, trailAt);
      stances.push({
        contacts: [leading, trailing],
        duration: steps.trail,
        turn: heading,
        prefer,
      });
      const pause: IAdvance["pause"] = move.pause;
      if (pause !== undefined) {
        pauseStances.push([index, stances.length]);
        stances.push({
          contacts: [leading, trailing],
          duration: pause.end - pause.start,
          turn: heading,
          prefer,
        });
      }
      turn = heading;
    }

    // Both hands brace on a walker's frame through the walk, so its keys keep
    // the trunk level instead of rolling it over each stance foot.
    const planning: IAutoMovieResult<ReturnType<typeof planSupport>, IAutoMovieMotionError, null> =
      readHumanValidation(context, () =>
        planSupport(
          { ...context, params: { stances } },
          undefined,
          walker,
          pauseStances.length === 0 ? undefined : pauseEvents,
        ),
      );
    const support: ReturnType<typeof planSupport> = planning.success ? planning.value : planning;
    const errors: IAutoMovieMotionError[] = [
      ...(prepared.success ? [] : prepared.errors),
      ...(support.success ? [] : support.errors),
    ];
    const warnings: IAutoMovieMotionError[] = [...(prepared.warnings ?? []), ...(support.warnings ?? [])];
    const plan: IAutoMovieMotionHumanActionPlan | null = support.value;
    if (plan === null) return failed([]);
    const end: number = plan.end;
    const samples: number[] = [
      ready,
      end,
      ...plan.events.map((event: IAutoMovieMotionEvent): number => event.time),
    ].filter(
      (value: number, at: number, list: readonly number[]): boolean =>
        value <= end && list.indexOf(value) === at,
    );
    const events: IAutoMovieMotionEvent[] = [...plan.events];
    for (const [index, move] of moves.entries()) {
      if (move.start > end) break;
      if (move.end <= end)
        events.push({ name: `aidPlant${index + 1}`, time: move.end });
      if (move.brace !== undefined)
        for (
          const [name, time] of
          [["aidLoad", move.brace.start], ["aidUnload", move.brace.end]] as const
        )
          if (time <= end) events.push({ name: `${name}${index + 1}`, time });
      for (const u of [0, 0.25, 0.5, 0.75, 1])
        sample(move.start + u * (move.end - move.start));
      if (move.pause !== undefined) {
        const { start: halted, end: resumed }: IAdvancePause = move.pause;
        for (const u of [0, 0.25, 0.5, 0.75, 1])
          sample(halted + u * (resumed - halted));
      }
    }
    function sample(t: number): void {
      if (t <= end && !samples.includes(t)) samples.push(t);
    }
    function pauseEvents(
      supportEvents: readonly IAutoMovieMotionEvent[],
      timing: readonly IAutoMovieMotionHumanBase.ISupportStanceEvents[],
    ): IAutoMovieMotionEvent[] {
      const marked: IAutoMovieMotionEvent[] = [...supportEvents];
      // A hold uses the solved stance keys. The resume at an incomplete
      // stance stays absent, including when the hold would end the action.
      for (const [station, stance] of pauseStances) {
        const paused: IAutoMovieMotionHumanBase.ISupportStanceEvents | undefined = timing[stance - 1];
        const resumed: IAutoMovieMotionHumanBase.ISupportStanceEvents | undefined = timing[stance];
        if (paused !== undefined) marked.push({
          name: `aidPause${station + 1}`,
          time: supportEvents[paused.stance]!.time,
        });
        if (resumed !== undefined) marked.push({
          name: `aidResume${station + 1}`,
          time: supportEvents[resumed.stance]!.time,
        });
      }
      return marked;
    }
    const stations: (IHumanAidWalkGripStation & { time: number })[] = [];
    for (const t of samples) {
      const intended: IAutoMovieRigidTransform = frameAt(t);
      const actual: IAutoMovieRigidTransform = placed(t);
      if (
        AutoMovieCoreVector3.distance(actual.position, intended.position) >
          FLOOR ||
        AutoMovieCoreQuaternion.angle(actual.rotation, intended.rotation) > 1
      )
        return failed(refuse(
          "prop",
          params.prop,
          "the staged track disagrees with the aid's authored floor stations",
        ).errors);
      if (t >= ready)
        stations.push({
          time: t,
          frame: actual,
          body: plan.posture(t),
        });
    }

    const handover: IFixedHumanHandover | undefined = context.handover;
    const fixed = handover?.fixed;
    const fitAt = (
      observations: readonly IHumanAidWalkGripStation[],
    ): ReturnType<typeof humanAidWalkGripFit> => {
      const shapes = prop.prop.shapes ?? [];
      return prepareFixedHumanPlan(
        context,
        fixed === undefined ? undefined : (fixed.aidGrip ??= {}),
        { subject: params.prop, shapes, affordances, start, kind: params.kind, sides, observations },
        () => humanAidWalkGripFit(
          body, entry, params.prop, shapes, affordances, start, params.kind, sides, observations,
        ),
      );
    };
    const cuff = params.kind === "crutch"
      ? affordances.find((a) => a.id === "cuff" && a.kind === "circular-aperture")
      : undefined;
    let fittedCuff: ReturnType<typeof prepareHumanAidWalkCuff>;
    if (cuff !== undefined && stations.length >= 2) {
      const handle = affordances.find((a) => a.id === "grip" && a.kind === "handle");
      if (handle !== undefined)
        fittedCuff = prepareHumanAidWalkCuff(
          body, side, handle, cuff, prop.prop.shapes ?? [], stations,
          (time) => ({ time, frame: placed(time), body: plan.posture(time) }),
        );
      if (fittedCuff === undefined)
        return failed(refuse("cuff", params.prop, "no fitted grip kept the forearm through the cuff").errors);
    }
    let fit: ReturnType<typeof humanAidWalkGripFit> = fittedCuff === undefined
      ? fitAt(stations)
      : { success: true, value: [fittedCuff.hand] };
    let lean: ReturnType<typeof prepareHumanAidWalkLean>;
    if (!fit.success && params.kind === "cane") {
      const handle = affordances.find((a) => a.kind === "handle" && a.id === "grip");
      if (handle !== undefined) {
        const candidate = prepareHumanAidWalkLean(body, side, params.prop, handle, stations);
        if (candidate !== undefined) {
          const retry = fitAt(stations.map(({ frame, body: base }) => ({
            frame, body: candidate(base, 1),
          })));
          if (retry.success) {
            fit = retry;
            lean = candidate;
          }
        }
      }
    }
    warnings.push(...(fit.warnings ?? []));
    if (!fit.success) return failed(fit.errors);
    const hands: readonly IHumanAidWalkGripHand[] = fit.value;

    const { share } = AutoMovieCoreMotionSampling.prepareMinimumJerk();
    const grips: readonly {
      hand: IHumanAidWalkGripHand;
      hold: ReturnType<typeof prepareHumanMountRiderHold>;
      target: ReturnType<typeof prepareHumanAidWalkGripTarget>;
    }[] = fittedCuff !== undefined ? [] : hands.map((
      hand: IHumanAidWalkGripHand,
    ) => ({
      hand,
      hold: prepareHumanMountRiderHold(body, hand.side),
      target: prepareHumanAidWalkGripTarget(
        hand.affordance,
        hand.offset,
        hand.angle,
        hand.palm,
        hand.side,
      ),
    }));
    const stage = (
      read: IAutoMovieMotionHumanActionPlan.Read,
    ): IAutoMovieMotionHumanActionPlan.Read => (
      t,
      projection,
      evaluation,
    ): IAutoMovieMotionHumanPosture => {
      const beneath: IAutoMovieMotionHumanPosture = read(
        t,
        projection,
        evaluation,
      );
      if (fittedCuff !== undefined)
        return fittedCuff.apply(t, beneath, placed(t));
      const weight: number = share(Math.min(1, Math.max(0, t / ready)));
      const base = lean === undefined ? beneath : lean(beneath, weight);
      const frame: IAutoMovieRigidTransform = placed(t);
      const limbs: IAutoMovieMotionHumanPosture["limbs"] = { ...base.limbs };
      const joints: IAutoMovieMotionHumanPosture["joints"] = { ...base.joints };
      for (const { hand, hold, target } of grips) {
        const held: IAutoMovieMotionHumanMountRider.IHoldResult = hold(
          base,
          target(frame),
          weight,
          hand.digits,
        );
        if (hand.side === "left") limbs.leftArm = held.arm;
        else limbs.rightArm = held.arm;
        Object.assign(joints, held.fingers);
      }
      return { ...base, joints, limbs };
    };

    const value: IAutoMovieMotionHumanActionPlan = {
      ...plan,
      posture: stage(plan.posture),
      preparePosture: (channels) => stage(plan.preparePosture?.(channels) ?? plan.posture),
      yields: ["head"],
      contacts: [
        ...plan.contacts,
        ...prepareHumanAidWalkGripContacts(
          hands,
          moves.filter(({ brace }: IAdvance): boolean => brace === undefined || brace.start < end),
          params.prop,
          ready,
          end,
        ),
      ],
      events: events.sort(
        (a: IAutoMovieMotionEvent, b: IAutoMovieMotionEvent): number =>
          a.time - b.time,
      ),
    };
    return errors.length === 0
      ? { success: true, value, ...notices() }
      : { success: false, value, errors, ...notices() };

    function failed(
      additional: readonly IAutoMovieMotionError[],
    ): IAutoMovieResult.IFailure<null, IAutoMovieMotionError> {
      return { success: false, value: null, errors: [...errors, ...additional], ...notices() };
    }

    function notices(): Pick<IAutoMovieResult.ISuccess<null, IAutoMovieMotionError>, "warnings"> {
      return warnings.length === 0 ? {} : { warnings: [...new Set(warnings)] };
    }
  },
};

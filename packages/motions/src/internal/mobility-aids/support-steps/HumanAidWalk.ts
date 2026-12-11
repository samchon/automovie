import {
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieMotionError,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanAidWalk,
  IAutoMovieMotionHumanMountRider,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanSupport,
  IAutoMovieQuaternion,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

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
import { prepareHumanAidWalkGripContacts } from "./prepareHumanAidWalkGripContacts";
import { prepareHumanAidWalkGripTarget } from "./prepareHumanAidWalkGripTarget";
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
 * 2011, the speed below which an older adult is frail). The opening stance
 * takes a quarter of the first station's time.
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
  ): IAutoMovieResult<IAutoMovieMotionHumanAidWalk.Track, IAutoMovieMotionError, IAutoMovieMotionHumanAidWalk.Track | null> => {
    const prepared = trajectory(start, params);
    if (prepared.value === null) return { ...prepared, value: null };
    const { moves }: ITrajectory = prepared.value;
    const frameAt: (t: number) => IAutoMovieRigidTransform = prepareFrameAt(
      moves,
      start,
    );
    return {
      ...prepared,
      value: (t: number): IAutoMovieRigidTransform => frameAt(t - offset),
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
      AutoMovieEngineQuaternion.rotateVector(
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
    const prepared = trajectory(start, params);
    if (prepared.value === null) return { ...prepared, value: null };
    const { ready, moves }: ITrajectory = prepared.value;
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
      AutoMovieEngineVector3.prepareLerp(initial[0]!, initial[1]!)(0.5);
    const about: (angleDeg: number) => IAutoMovieQuaternion =
      AutoMovieEngineQuaternion.prepareAxisAngle(UP);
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
      const next: IAutoMovieVector3 = AutoMovieEngineVector3.add(center, {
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
        AutoMovieEngineVector3.add(
          next,
          AutoMovieEngineQuaternion.rotateVector(
            rotation,
            AutoMovieEngineVector3.subtract(initial[0]!, center),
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
        AutoMovieEngineVector3.add(
          next,
          AutoMovieEngineQuaternion.rotateVector(
            rotation,
            AutoMovieEngineVector3.subtract(initial[1]!, center),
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
    const plan: IAutoMovieMotionHumanActionPlan = planSupport(
      {
        ...context,
        params: { stances },
      },
      undefined,
      walker,
      pauseStances.length === 0
        ? undefined
        : (events, timing): IAutoMovieMotionEvent[] => [
            ...events,
            // The pause begins and ends on the solved support keys. A
            // terminal pause's resume falls exactly on the action end.
            ...pauseStances.flatMap(
              ([station, stance]): IAutoMovieMotionEvent[] => [
                {
                  name: `aidPause${station + 1}`,
                  time: events[timing[stance - 1]!.stance]!.time,
                },
                {
                  name: `aidResume${station + 1}`,
                  time: events[timing[stance]!.stance]!.time,
                },
              ],
            ),
          ],
    );
    const samples: number[] = [
      ready,
      plan.end,
      ...plan.events.map((event: IAutoMovieMotionEvent): number => event.time),
    ].filter(
      (value: number, at: number, list: readonly number[]): boolean =>
        list.indexOf(value) === at,
    );
    const events: IAutoMovieMotionEvent[] = [...plan.events];
    for (const [index, move] of moves.entries()) {
      events.push({
        name: `aidPlant${index + 1}`,
        time: move.end,
      });
      if (move.brace !== undefined)
        events.push(
          { name: `aidLoad${index + 1}`, time: move.brace.start },
          { name: `aidUnload${index + 1}`, time: move.brace.end },
        );
      for (const u of [0, 0.25, 0.5, 0.75, 1])
        if (!samples.includes(move.start + u * (move.end - move.start)))
          samples.push(move.start + u * (move.end - move.start));
      if (move.pause !== undefined) {
        const { start: halted, end: resumed }: IAdvancePause = move.pause;
        for (const u of [0, 0.25, 0.5, 0.75, 1])
          if (!samples.includes(halted + u * (resumed - halted)))
            samples.push(halted + u * (resumed - halted));
      }
    }
    const stations: IHumanAidWalkGripStation[] = [];
    for (const t of samples) {
      const intended: IAutoMovieRigidTransform = frameAt(t);
      const actual: IAutoMovieRigidTransform = placed(t);
      if (
        AutoMovieEngineVector3.distance(actual.position, intended.position) >
          FLOOR ||
        AutoMovieEngineQuaternion.angle(actual.rotation, intended.rotation) > 1
      )
        return refuse(
          "prop",
          params.prop,
          "the staged track disagrees with the aid's authored floor stations",
        );
      if (t >= ready)
        stations.push({
          frame: actual,
          body: plan.posture(t),
        });
    }

    const fit = humanAidWalkGripFit(
      body,
      entry,
      params.prop,
      prop.prop.shapes ?? [],
      affordances,
      start,
      params.kind,
      sides,
      stations,
    );
    if (!fit.success)
      return prepared.success
        ? fit
        : { ...fit, errors: [...prepared.errors, ...fit.errors] };
    const hands: readonly IHumanAidWalkGripHand[] = fit.value;

    const { share } = AutoMovieEngineMotionSampling.prepareMinimumJerk();
    const grips: readonly {
      hand: IHumanAidWalkGripHand;
      hold: ReturnType<typeof prepareHumanMountRiderHold>;
      target: ReturnType<typeof prepareHumanAidWalkGripTarget>;
    }[] = hands.map((hand: IHumanAidWalkGripHand) => ({
      hand,
      hold: prepareHumanMountRiderHold(body, hand.side),
      target: prepareHumanAidWalkGripTarget(
        hand.affordance,
        hand.offset,
        hand.angle,
        hand.palm,
      ),
    }));
    const stage = (read: IAutoMovieMotionHumanActionPlan.Read): IAutoMovieMotionHumanActionPlan.Read => (
      t,
      projection,
      evaluation,
    ): IAutoMovieMotionHumanPosture => {
      const base: IAutoMovieMotionHumanPosture = read(
        t,
        projection,
        evaluation,
      );
      const frame: IAutoMovieRigidTransform = placed(t);
      const limbs: IAutoMovieMotionHumanPosture["limbs"] = { ...base.limbs };
      const joints: IAutoMovieMotionHumanPosture["joints"] = { ...base.joints };
      const weight: number = share(Math.min(1, Math.max(0, t / ready)));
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
        ...prepareHumanAidWalkGripContacts(hands, moves, params.prop, ready, plan.end),
      ],
      events: events.sort(
        (a: IAutoMovieMotionEvent, b: IAutoMovieMotionEvent): number =>
          a.time - b.time,
      ),
    };
    return { ...prepared, value };
  },
};

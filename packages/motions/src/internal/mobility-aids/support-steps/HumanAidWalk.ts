import {
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanAidWalk,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanMountRider,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanSupport,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { planSupport } from "../../../compose/locomotion/planSupport";
import {
  prepareSupportContactOnFloors,
} from "../../../compose/locomotion/prepareSupportContactOnFloors";
import { standQuietKey } from "../../../compose/locomotion/standQuietKey";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { HumanMountRider } from "../../../lexicon/internal/HumanMountRider";
import { humanAidWalkGrip } from "./humanAidWalkGrip";
import { humanAidWalkSteps } from "./humanAidWalkSteps";
import { prepareHumanAidWalkSteps } from "./prepareHumanAidWalkSteps";

/*
 * A floor-aid gait with an explicit prop curve and body fitting on the same
 * clock.
 *
 * A walker advances while both feet support the actor. A cane or crutch
 * advances during the opposite foot's swing. The parked aid stays fixed. The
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
  ): ((t: number) => IAutoMovieRigidTransform) => {
    const { moves }: ITrajectory = trajectory(start, params);
    const frameAt: (t: number) => IAutoMovieRigidTransform = prepareFrameAt(
      moves,
      start,
    );
    return (t: number): IAutoMovieRigidTransform => frameAt(t - offset);
  },
  plan: (
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanAidWalk>,
  ): IAutoMovieMotionHumanActionPlan => {
    const { params, body }: typeof context = context;
    const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
    const prop: ReturnType<typeof context.prop> = context.prop(params.prop);
    const start: IAutoMovieRigidTransform = prop.frame(context.offset);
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
    const { ready, moves }: ITrajectory = trajectory(start, params);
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
    const land: ReturnType<typeof humanAidWalkSteps.prepareLand> =
      humanAidWalkSteps.prepareLand(context);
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
    for (const [index, station] of params.stations.entries()) {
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
      const steps: humanAidWalkSteps.ISteps = stepsAt(
        index,
        station.duration,
      );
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
      const pause: IAdvance["pause"] = moves[index]!.pause;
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
      for (const u of [0, 0.25, 0.5, 0.75, 1])
        if (!samples.includes(move.start + u * (move.end - move.start)))
          samples.push(move.start + u * (move.end - move.start));
      if (move.pause !== undefined) {
        const { start: halted, end: resumed }: IAdvance.IPause = move.pause;
        for (const u of [0, 0.25, 0.5, 0.75, 1])
          if (!samples.includes(halted + u * (resumed - halted)))
            samples.push(halted + u * (resumed - halted));
      }
    }
    const stations: humanAidWalkGrip.IStation[] = [];
    for (const t of samples) {
      const intended: IAutoMovieRigidTransform = frameAt(t);
      const actual: IAutoMovieRigidTransform = prop.frame(context.offset + t);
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
          frame: intended,
          body: plan.posture(t),
        });
    }

    const hands: readonly humanAidWalkGrip.IHand[] = humanAidWalkGrip.fit(
      body,
      entry,
      params.prop,
      prop.prop.shapes ?? [],
      affordances,
      start,
      params.kind,
      sides,
      stations,
      refuse,
    );

    const { share } = AutoMovieEngineMotionSampling.prepareMinimumJerk();
    const grips: readonly {
      hand: humanAidWalkGrip.IHand;
      hold: ReturnType<typeof HumanMountRider.prepareHold>;
      target: ReturnType<typeof humanAidWalkGrip.prepareTarget>;
    }[] = hands.map((hand: humanAidWalkGrip.IHand) => ({
      hand,
      hold: HumanMountRider.prepareHold(body, hand.side),
      target: humanAidWalkGrip.prepareTarget(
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
      const frame: IAutoMovieRigidTransform = frameAt(t);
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

    return {
      ...plan,
      posture: stage(plan.posture),
      preparePosture: (channels) => stage(plan.preparePosture?.(channels) ?? plan.posture),
      yields: ["head"],
      contacts: [
        ...plan.contacts,
        ...hands.map(
          (
            hand: humanAidWalkGrip.IHand,
          ): IAutoMovieMotionHumanContactWindow => ({
            part: `${hand.side}Hand`,
            kind: "grip",
            start: ready / plan.end,
            end: 1,
            support: { kind: "prop", subject: params.prop, carries: false },
          }),
        ),
      ],
      events: events.sort(
        (a: IAutoMovieMotionEvent, b: IAutoMovieMotionEvent): number =>
          a.time - b.time,
      ),
    };
  },
};

/*
 * The prop's visible lift for authored film clearance, metres.
 */
const LIFT: number = 0.04;

/*
 * Support alignment of the aid to the floor, in metres.
 */
const FLOOR: number = 0.01;

/*
 * Fixed world vertical for floor, pivot and grip reads.
 */
const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

/*
 * Name the aid or route setting that prevents motion.
 */
function refuse(axis: string, value: unknown, reason: string): never {
  throw new AutoMovieMotionHumanRefusal({
    kind: "affordance",
    axis,
    value,
    reason,
    fix: "place the declared aid on the floor, with reachable grips and stations",
  });
}

/*
 * Keep the named planted foot when its other foot makes the next step.
 */
function foot(
  side: AutoMovieHumanSide,
  at: IAutoMovieVector3,
): IAutoMovieMotionHumanSupport.IContact {
  return {
    part: `${side}Foot`,
    kind: "bear",
    target: { kind: "point", frame: "world", at, normal: UP },
  };
}

/*
 * Resolve the same lift, touchdown and stationary windows for prop and body.
 */
function trajectory(
  start: IAutoMovieRigidTransform,
  props: IAutoMovieMotionHumanAidWalk,
): ITrajectory {
  const first: IAutoMovieMotionHumanAidWalk.IStation | undefined =
    props.stations[0];
  if (first === undefined)
    return refuse("stations", 0, "an aided route needs at least one station");
  const ready: number = first.duration / 4;
  const walker: boolean = props.kind === "walker";
  let t: number = ready;
  let old: IAutoMovieRigidTransform = start;
  const moves: IAdvance[] = [];
  const about: (angleDeg: number) => IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareAxisAngle(UP);
  for (const [index, station] of props.stations.entries()) {
    const heading: number = station.turn ?? 0;
    if (station.duration <= 0)
      return refuse("stations", index, "the station time must be positive");
    const duration: number = station.duration / (walker ? 3 : 2);
    // The aid moves rigidly with the walker: displaced by the station and
    // turned about the entry station (`origin`), or about its own staged
    // frame when none is given: p' = p + d + (R - I)(p - origin).
    const turn: IAutoMovieQuaternion = about(heading);
    const pivot: IAutoMovieVector3 = props.origin ?? start.position;
    const pose: IAutoMovieRigidTransform = {
      position: AutoMovieEngineVector3.add(
        AutoMovieEngineVector3.add(pivot, {
          x: station.x,
          y: 0,
          z: station.z,
        }),
        AutoMovieEngineQuaternion.rotateVector(
          turn,
          AutoMovieEngineVector3.subtract(start.position, pivot),
        ),
      ),
      rotation: AutoMovieEngineQuaternion.multiply(turn, start.rotation),
    };
    const parked: number = t + station.duration;
    const pause: number = AutoMovieMotionHumanRefusal.Bound.within(
      "pause",
      station.pause ?? 0,
      0,
      Number.MAX_VALUE,
      "s",
    );
    const next: number = parked + pause;
    if (pause > 0 && next <= parked)
      return refuse("pause", pause, "the hold must advance the route clock");
    moves.push({
      start: t,
      end: t + duration * (walker ? 1 : 2 / 3),
      floor: [old, pose],
      pause: pause === 0 ? undefined : { start: parked, end: next },
    });
    old = pose;
    t = next;
  }
  return { ready, moves };
}

/*
 * Read the supported prop pose or its single minimum-jerk swing between
 * placements.
 */
function prepareFrameAt(
  moves: readonly IAdvance[],
  start: IAutoMovieRigidTransform,
): (t: number) => IAutoMovieRigidTransform {
  const { share } = AutoMovieEngineMotionSampling.prepareMinimumJerk();
  const first: IAutoMovieRigidTransform = structuredClone(start);
  const swings: readonly {
    move: IAdvance;
    duration: number;
    position: (ratio: number) => IAutoMovieVector3;
    rotation: (ratio: number) => IAutoMovieQuaternion;
  }[] = moves.map((move: IAdvance) => ({
    move,
    duration: move.end - move.start,
    position: AutoMovieEngineVector3.prepareLerp(
      move.floor[0].position,
      move.floor[1].position,
    ),
    rotation: AutoMovieEngineQuaternion.prepareSlerp(
      move.floor[0].rotation,
      move.floor[1].rotation,
    ),
  }));
  return (t: number): IAutoMovieRigidTransform => {
    let stable: IAutoMovieRigidTransform = first;
    for (const { move, duration, position, rotation } of swings) {
      if (t < move.start) return structuredClone(stable);
      if (t < move.end) {
        const u: number = (t - move.start) / duration;
        const blend: number = share(u);
        const swung: IAutoMovieVector3 = position(blend);
        const height: number = share(2 * Math.min(u, 1 - u));
        return {
          position: { ...swung, y: swung.y + LIFT * height },
          rotation: rotation(blend),
        };
      }
      stable = move.floor[1];
    }
    return structuredClone(stable);
  };
}

/*
 * One prop advance and the floor poses it joins, in film seconds and world
 * metres.
 */
interface IAdvance {
  /*
   * Lift begins.
   */
  start: number;

  /*
   * The next tip becomes planted.
   */
  end: number;

  /*
   * Start and finish floor poses.
   */
  floor: readonly [IAutoMovieRigidTransform, IAutoMovieRigidTransform];

  /*
   * The optional hold after both feet reach this station.
   */
  pause: IAdvance.IPause | undefined;
}

/*
 * The hold after an advance, in seconds from the action's start.
 */
namespace IAdvance {
  export interface IPause {
    /*
     * Both feet reach the station.
     */
    start: number;

    /*
     * The route clock goes on.
     */
    end: number;
  }
}

/*
 * The aid's trajectory: when the body is ready and each advance after it.
 */
interface ITrajectory {
  /*
   * Seconds from the action's start of the opening stance that settles the
   * grip, a quarter of the first station's time; the first advance begins
   * then.
   */
  ready: number;

  /*
   * Each aid advance in order.
   */
  moves: readonly IAdvance[];
}

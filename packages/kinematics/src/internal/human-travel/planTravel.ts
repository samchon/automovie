import {
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryMath as Math3,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  IAutoMovieCompilerRegistry as Registry,
  IAutoMovieMotionFrameTarget,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IGaitContact } from "../human-gait/IGaitContact";
import type { IGaitKnot } from "../human-gait/IGaitKnot";
import type { IGaitLeg } from "../human-gait/IGaitLeg";
import type { IGaitPlan } from "../human-gait/IGaitPlan";
import type { IGaitStance } from "../human-gait/IGaitStance";
import { LONGEST_STEP } from "../human-gait/LONGEST_STEP";
import { offsetPath } from "../human-gait/offsetPath";
import { placeLevel } from "../human-gait/placeLevel";
import { planPursuit } from "../human-gait/planPursuit";
import { planWalk } from "../human-gait/planWalk";
import { readKnot } from "../human-gait/readKnot";
import { motionFailure } from "../motion/motionFailure";
import type { IBlockedRoute } from "./IBlockedRoute";
import type { ITravelGap } from "./ITravelGap";
import type { ITravelPlan } from "./ITravelPlan";
import type { ITravelRequest } from "./ITravelRequest";
import { findClearWay } from "./findClearWay";
import { findGapCrossing } from "./findGapCrossing";
import { leadThroughGap } from "./leadThroughGap";
import { listFootfalls } from "./listFootfalls";
import { measureTravelGap } from "./measureTravelGap";
import { readTravelFacing } from "./readTravelFacing";
import { resolveTravelGait } from "./resolveTravelGait";
import { resolveTravelGoal } from "./resolveTravelGoal";
import { weighGapTurn } from "./weighGapTurn";

type Failure = IAutoMovieResult.IFailure<null, Registry.IRelative<string>>;
type Planned = IAutoMovieResult<IGaitPlan, Registry.IRelative<string>, null>;

const ORIGIN: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

// The steepest walking surface that is not a ramp (2010 ADA Standards, 403.3).
// A smaller change of height is a step at the start of the leg.
const RAMP: number = 1 / 20;

/** One walk from rest to rest within a route. */
interface IStage {
  from: IGaitStance;

  /** Where the root goes through, the last one where it rests. */
  places: readonly IAutoMovieVector3[];
  arrival?: number;

  /** Seconds from the route's start, and those that the stage may take. */
  opens: number;
  allotted?: number;

  /** Which of the places, counted from 1, is the first behind the gap of the route. No gap when absent. */
  through?: number;
}

/**
 * Plan the steps of a route: a walk or a run between rests, or the pursuit of a
 * place that moves.
 *
 * A route without a pace of its own fills its window. One with a pace keeps its
 * speed and stands once it has arrived. A way that is blocked ends at the last
 * clear place, after the share of the window that this part of the way takes.
 */
export function planTravel(request: ITravelRequest): IAutoMovieResult<ITravelPlan, Registry.IRelative<string>, null> {
  const { part, stance: { body, entry }, seconds, passes, fastest, draw, wander, resolved } = request;
  const route: ITravelRequest["part"]["props"] = part.props;
  function refuse(field: string, kind: string, expected: string, reason: string): Failure {
    return motionFailure("motion.travel", kind, field, expected, reason, ["props", field]);
  }
  function late(allotted: number, missing: number): Failure {
    return motionFailure("motion.travel", "timing", allotted, "at least " + (allotted + missing) + " seconds",
      "The route needs " + missing + " more seconds.");
  }

  const style: ReturnType<typeof resolveTravelGait> = resolveTravelGait(request);
  if (!style.success) return style;
  const { gait, carriage, runs, lift, stiff, landing } = style.value;
  /** The middle between both soles where the root rests at a place. */
  function underRoot(place: IAutoMovieVector3, heading: number): IAutoMovieVector3 {
    return placeLevel(place, heading, V.scale(body.root, -1)).position;
  }
  const look: ReturnType<typeof readTravelFacing> = runs ? "path" : readTravelFacing(request);
  if (!look) return refuse("facing", "reference", "a placed frame", "What the chest faces has no place when the route opens.");
  const on: string | undefined = route.on?.prop;
  const { path, station } = resolved ?? {};
  if (route.station && !station)
    return refuse("station", "reference", "a placed formation", "The slot has no path.");

  // Who only wants to arrive walks to where the target comes to rest.
  const rest: IGaitKnot | undefined = route.track === true ? path?.at(-1) : undefined;
  const goal: ReturnType<typeof resolveTravelGoal> = resolveTravelGoal(rest
    ? { ...request, resolved: { ...resolved, target: placeLevel(rest.position, rest.heading, ORIGIN) } } : request);
  if (!goal.success) return goal;
  /** What the trunk keeps still, where a stage turned it for a gap. */
  let stills: ITravelPlan["stills"];

  if (station || (route.track === "pace" && path && path.length > 1)) {
    for (const field of ["steps", "cadence", "via", "pass", "between", "avoid", "within"] as const)
      if (route[field] !== undefined)
        return refuse(field, "service", "a free way to the moving place", "The steps already follow the place that moves.");
    const { delay = 0 } = route;
    if (typeof delay !== "number")
      return refuse("delay", "service", "seconds", "The reaction time has not been settled.");
    const kept: readonly IGaitKnot[] = station ?? offsetPath(path!, goal.value.offset, delay);
    const place: IGaitKnot[] = kept.map((knot: IGaitKnot): IGaitKnot => ({ ...knot,
      position: underRoot(knot.position, look === "path" ? knot.heading : look.at(knot.position, knot.second)) }));
    const read: (second: number) => IGaitKnot = readKnot(kept);
    const planned: Planned = planPursuit({ entry, body, gait, place, draw, wander,
      ...(seconds !== undefined && { seconds }), ...(on !== undefined && { on }),
      ...(look !== "path" ? { facing: (second: number): number => look.at(read(second).position, second) }
        : station && { facing: (second: number): number => read(second).heading }) });
    return planned.success ? { success: true, value: finish([{ start: 0, plan: planned.value }]) } : planned;
  }

  let beat: Parameters<typeof planWalk>[0]["beat"];
  if (route.cadence) {
    const { foot = "left", index = 0 } = route.cadence;
    const beats: readonly number[] = resolved?.beats ?? [];
    if (beats.length < 2 || beats[index] === undefined)
      return refuse("cadence", "reference", "a track with the answered beat and a period", "The beat track has no such beat.");
    beat = { foot, second: beats[index], period: (beats.at(-1)! - beats[0]!) / (beats.length - 1) };
  }

  const measured: ReturnType<typeof measureTravelGap> = measureTravelGap(request);
  if (!measured.success) return measured;
  const gap: ITravelGap | null = measured.value;
  if (gap && gap.turn > 0 && runs)
    return refuse("between", "parameter", "a gap that a body facing its way fits, or a walk", "A run faces along its path.");
  // One long step takes the trunk into its turn beside a gap, and one out of it.
  const turning: number = LONGEST_STEP * body.hipHeight;

  /** Walk through places from rest to rest. */
  function walk({ from, places, arrival, opens, allotted, through }: IStage): IAutoMovieResult<
    { plan: IGaitPlan; refusal?: IBlockedRoute }, Registry.IRelative<string>, null
  > {
    const start: IAutoMovieVector3 = V.mean([from.feet.left.position, from.feet.right.position]);
    const final: IAutoMovieVector3 = places.at(-1)!;
    // A body that already stands there only turns, about its soles.
    const turns: boolean = places.every((place: IAutoMovieVector3): boolean =>
      V.horizontalDistance(place, from.root.position) <= Film.FILM_REFINEMENT);
    const rests: number = arrival ?? (look && look !== "path" ? look.at(final, opens)
      : V.heading(V.subtract(final, places.at(-2) ?? from.root.position)));
    const soles: IAutoMovieVector3[] = [
      ...places.slice(0, -1).map((place: IAutoMovieVector3): IAutoMovieVector3 => ({ ...place, y: place.y - body.root.y })),
      underRoot(final, rests),
    ];
    const roots: readonly IAutoMovieVector3[] = [from.root.position, ...places];
    const passage: ReturnType<typeof leadThroughGap> | null = !gap || through === undefined ? null
      : leadThroughGap({ gap: levelGap(gap, roots[through - 1]!, roots[through]!), roots, soles: [start, ...soles], to: through,
        facing: look && look !== "path" ? look.at(gap.middle, opens) : undefined, turning, underRoot, request });
    /** How much of the turn for the gap a place takes on. */
    function weigh(place: IAutoMovieVector3): number {
      return passage && gap!.turn > 0 ? weighGapTurn(passage.turned, place) : 0;
    }
    if (passage && gap!.turn > 0) stills = { turned: passage.turned, root: body.root };
    const open: ReturnType<typeof findClearWay> = passage === null ? turns ? { places: [] } : findClearWay(start, soles, request)
      : passage && { ...passage, places: passage.legs.map((leg): IAutoMovieVector3 => leg.to) };
    if (!open) return refuse(route.within ? "within" : "avoid", "reference", "a clearance or a measured breadth",
      "The breadth of the body is unknown.");
    const { places: clear, refusal, room } = open;
    if (refusal && !clear.length) return refuse(route.within ? "within" : "avoid", "reach", "a way that is clear", refusal.reason);

    const starts: IAutoMovieVector3[] = [start, ...clear.slice(0, -1)];
    const marks: number[] = [];
    let total: number = 0;
    for (const [k, to] of clear.entries()) {
      marks.push(total);
      total += V.horizontalDistance(starts[k]!, to);
    }
    // `clock` gives the second of the route at which the body has gone a distance.
    function lay(clock: (distance: number) => number, fill?: number): Planned {
      const legs: IGaitLeg[] = clear.map((to: IAutoMovieVector3, k: number): IGaitLeg => {
        const at: IAutoMovieVector3 = starts[k]!;
        const own: IGaitLeg["facing"] = look && look !== "path"
          ? (spot: IAutoMovieVector3): number => look.at(spot, clock(marks[k]! + V.horizontalDistance(at, spot))) : undefined;
        const turned: boolean = Math.max(weigh(at), weigh(to)) > 0;
        const along: number = V.heading(V.subtract(to, at));
        return { to, room: passage?.legs[k]?.room ?? room, slope: Math.abs(to.y - at.y) > RAMP * V.horizontalDistance(at, to),
          facing: !turned ? own : (spot: IAutoMovieVector3): number => {
            const usual: number = own?.(spot) ?? along;
            return usual + weigh(spot) * Math3.shortestDegrees(passage!.heading - usual);
          } };
      });
      // A body that comes to rest beside the gap takes the rest of its turn off there.
      const beside: boolean = weigh(clear.at(-1)!) > 0;
      const facing: number | undefined = refusal ? undefined : arrival ?? (beside ? rests : undefined);
      return planWalk({ entry: from, body, legs, gait, ...(route.steps && { steps: route.steps }),
        ...(facing !== undefined && { arrival: facing }), ...(fill !== undefined && { seconds: fill }),
        ...(beat && { beat: { ...beat, second: beat.second - opens } }), draw, wander,...(on !== undefined && { on }) });
    }
    function time(clock: (distance: number) => number): Planned {
      if (allotted === undefined || route.steps || beat) return lay(clock, allotted);
      const keeps: boolean = route.pace !== undefined && !runs;
      if (!keeps && !refusal) return lay(clock, allotted);
      const own: Planned = lay(clock);
      if (!own.success) return own;
      const { seconds: natural }: IGaitPlan = own.value;
      if (natural > allotted) return keeps ? late(allotted, natural - allotted) : lay(clock, allotted);
      if (!refusal) return fastest ? lay(clock, allotted) : { success: true, value: hold(own.value, allotted) };
      const share: number = total / (total + V.horizontalDistance(refusal.stop, refusal.requested));
      return natural < allotted * share && (!keeps || fastest) ? lay(clock, allotted * share) : own;
    }
    let planned: Planned = time((): number => opens);
    if (!planned.success) return planned;
    if (look && look !== "path" && look.moves && total > 0) {
      // The gait is even between its first and its last landing, so the way is even in time.
      const { contacts }: IGaitPlan = planned.value;
      const first: number = Math.min(...contacts.map((contact: IGaitContact): number => contact.end));
      const last: number = Math.max(...contacts.map((contact: IGaitContact): number => contact.start));
      planned = time((distance: number): number => opens + first + (last - first) * distance / total);
      if (!planned.success) return planned;
    }
    return { success: true, value: { plan: planned.value, ...(refusal && { refusal }) } };
  }

  const via: IAutoMovieVector3[] = [];
  for (const [k, frame] of (route.via ?? []).entries()) {
    const place: IAutoMovieVector3 | undefined = placeOf(frame, resolved?.via?.[k]);
    if (!place) return refuse("via", "reference", "a placed frame", "A frame on the way has no place when the route opens.");
    // A place in the gap is one that the passage goes through anyway.
    if (!gap || !fillsGap(gap, place)) via.push(place);
  }
  const stages: { start: number; plan: IGaitPlan }[] = [];
  let from: IGaitStance = entry;
  let opens: number = 0;
  let stop: ReturnType<typeof resolveTravelGoal> | undefined;
  if (route.pass) {
    if (seconds === undefined || passes === undefined || passes <= 0 || passes >= seconds)
      return refuse("pass", "timing", "an instant between the route's two", "The stop on the way has no second of its own.");
    stop = resolveTravelGoal({ ...request,
      part: { ...part, props: { ...route, target: route.pass.target, gap: undefined, arrivalFacing: undefined } },
      resolved: { ...resolved, target: resolved?.pass } });
    if (!stop.success) return stop;
  }
  const before: IAutoMovieVector3[] = stop?.success ? [stop.value.position] : [];
  const crossing: ReturnType<typeof findGapCrossing> = gap ? findGapCrossing([entry.root.position, ...before, ...via, goal.value.position], gap) : undefined;
  if (gap && !crossing) return refuse("between", "parameter", "a route from one side of the gap to the other",
    "The route does not pass between both surfaces.");
  if (stop?.success) {
    const planned: ReturnType<typeof walk> = walk({ from, places: before, opens, allotted: passes,
      ...(crossing?.to === 1 && { through: 1 }),
      ...(stop.value.heading !== undefined && { arrival: stop.value.heading }) });
    if (!planned.success) return planned;
    const { plan, refusal } = planned.value;
    stages.push({ start: 0, plan });
    if (refusal) return { success: true, value: finish(stages, refusal) };
    from = leaveStance(plan, entry);
    opens = passes!;
  }
  const planned: ReturnType<typeof walk> = walk({ from, places: [...via, goal.value.position], opens,
    ...(crossing && crossing.to > before.length && { through: crossing.to - before.length }),
    ...(seconds !== undefined && { allotted: seconds - opens }),
    ...(goal.value.heading !== undefined && { arrival: goal.value.heading }) });
  if (!planned.success) return planned;
  stages.push({ start: opens, plan: planned.value.plan });
  return { success: true, value: finish(stages, planned.value.refusal) };

  function finish(plans: readonly { start: number; plan: IGaitPlan }[], refusal?: IBlockedRoute): ITravelPlan {
    const { start, plan: last } = plans.at(-1)!;
    const straight: AutoMovieHumanSide | undefined = carriage.stiff;
    return {
      entry: placeLevel(entry.root.position, entry.root.heading, ORIGIN),
      exit: placeLevel(last.end.position, last.end.heading, ORIGIN),
      seconds: start + last.seconds, carriage, footfalls: plans.flatMap(listFootfalls),
      plans: plans.map(({ start: at, plan }): ITravelPlan["plans"][number] => ({ start: at, lift,
        plan: !straight && landing === undefined ? plan : { ...plan, contacts: plan.contacts.map((contact: IGaitContact): IGaitContact => ({
          ...contact, ...(contact.effector === `${straight}Foot` && { lift: stiff }),
          ...(landing !== undefined && contact.start > 0 && { pitch: landing }) })) } })),
      ...(on !== undefined && { on }), ...(stills && { stills }), ...(refusal && { refusal }),
    };
  }
}

/** Whether a place on the way lies between the surfaces of a gap. */
function fillsGap({ middle, axis, along, half }: ITravelGap, place: IAutoMovieVector3): boolean {
  const off: IAutoMovieVector3 = V.horizontal(V.subtract(place, middle));
  const on: number = V.dot(off, axis);
  return Math.abs(on) <= along && V.length(V.addScaled(off, axis, -on)) <= half;
}

/** Put the middle of a gap at the height of a root that goes from one place to another. */
function levelGap(gap: ITravelGap, from: IAutoMovieVector3, to: IAutoMovieVector3): ITravelGap {
  const before: number = V.horizontalDistance(from, gap.middle), after: number = V.horizontalDistance(gap.middle, to);
  const rise: number = to.y - from.y;
  // A step stands at the start of the way, so only a ramp is halfway up at the gap.
  const share: number = Math.abs(rise) > RAMP * (before + after) ? before / (before + after) : 0;
  return { ...gap, middle: { ...gap.middle, y: from.y + share * rise } };
}

function placeOf(frame: IAutoMovieMotionFrameTarget, resolved: IAutoMovieVector3 | undefined): IAutoMovieVector3 | undefined {
  return resolved ?? (frame.type === "world" ? frame.transform.position : undefined);
}

/** Stand on after a plan until a later second. */
function hold(plan: IGaitPlan, seconds: number): IGaitPlan {
  return { ...plan, seconds, contacts: plan.contacts.map((contact: IGaitContact): IGaitContact =>
    contact.end === plan.seconds ? { ...contact, end: seconds } : contact) };
}

/** The stance in which a plan ends. */
function leaveStance({ contacts, end }: IGaitPlan, entry: IGaitStance): IGaitStance {
  function sole(side: AutoMovieHumanSide): IGaitStance["feet"]["left"] {
    return contacts.filter((contact: IGaitContact): boolean => contact.effector === `${side}Foot`).at(-1)?.place ?? entry.feet[side];
  }
  return { root: end, feet: { left: sole("left"), right: sole("right") } };
}
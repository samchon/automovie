import { AutoMovieEngineKeyframeSearch } from "@automovie/engine";
import type { IAutoMovieTransform } from "@automovie/interface";

import type { AutoMovieArchetypeQuadrupedFooting } from "../../animals/AutoMovieArchetypeQuadrupedFooting";
import type { AutoMovieArchetypeQuadrupedGait } from "../../animals/AutoMovieArchetypeQuadrupedGait";
import type { AutoMovieArchetypeQuadrupedMotion } from "../../animals/AutoMovieArchetypeQuadrupedMotion";
import type { AutoMovieArchetypeTrajectory } from "../../core/AutoMovieArchetypeTrajectory";
import { carriesEquineFlightClock } from "../equine-flight/carriesEquineFlightClock";
import { prepareSwingEquineFlightClock } from "../equine-flight/prepareSwingEquineFlightClock";
import { prepareSwingQuadrupedMotionArchetype } from "../quadruped-anatomy/prepareSwingQuadrupedMotionArchetype";
import type { IQuadrupedRidePoseGoal } from "../quadruped-placement/IQuadrupedRidePoseGoal";
import type { IQuadrupedHoofTrackStance } from "./IQuadrupedHoofTrackStance";
import type { IQuadrupedSwingGoalLimb } from "./IQuadrupedSwingGoalLimb";
import type { IQuadrupedSwingGoalStance } from "./IQuadrupedSwingGoalStance";
import type { IQuadrupedSwingGoalSwing } from "./IQuadrupedSwingGoalSwing";
import type { IQuadrupedSwingGoalTrack } from "./IQuadrupedSwingGoalTrack";
import type { QuadrupedHoofTrackAim } from "./QuadrupedHoofTrackAim";
import type { QuadrupedHoofTrackAnchor } from "./QuadrupedHoofTrackAnchor";
import type { QuadrupedHoofTrackTarget } from "./QuadrupedHoofTrackTarget";
import type { QuadrupedSwingGoalRead } from "./QuadrupedSwingGoalRead";
import { elevationQuadrupedHoofTrack } from "./elevationQuadrupedHoofTrack";
import { ofQuadrupedGaitArchetype } from "./ofQuadrupedGaitArchetype";
import { prepareAnchorQuadrupedHoofTrack } from "./prepareAnchorQuadrupedHoofTrack";
import { prepareTargetQuadrupedHoofTrack } from "./prepareTargetQuadrupedHoofTrack";
import { rangeQuadrupedGaitArchetype } from "./rangeQuadrupedGaitArchetype";
import { weightQuadrupedSwingChord } from "./weightQuadrupedSwingChord";

/** Prepare the hoof goal reader over stance, flight and obstacle crossings. */
export function prepareQuadrupedSwingGoal(
  track: IQuadrupedSwingGoalTrack,
  input: IQuadrupedSwingGoalLimb,
): QuadrupedSwingGoalRead {
  const { limb, rest, clear, crossings, goal, tuck }: IQuadrupedSwingGoalLimb = input;
  const { species, strides, departure, worldAnchors, flight }: IQuadrupedSwingGoalTrack = track;
  const footing: AutoMovieArchetypeQuadrupedFooting.IPlan | undefined =
    track.trial ? undefined : track.ground;
  const baseLift: number = track.ground?.swingLift ?? 0;
  const fore: boolean = limb.endsWith("Fore");
  const end: keyof AutoMovieArchetypeQuadrupedGait.IGait["lift"] =
    fore ? "fore" : "hind";
  const under: number = rest[0]!.z + rest[4]!.z - rest[3]!.z;
  const first: number = strides.latest(limb, 0);
  const last: number = strides.latest(limb, strides.total);
  const stances: IQuadrupedSwingGoalStance[] = [];
  let phase: number = strides.landing(limb, first);
  let current: IQuadrupedHoofTrackStance =
    track.stance(phase, strides.strideOf(first), fore);
  const standing: AutoMovieArchetypeTrajectory.IState | undefined =
    departure !== undefined && phase <= 0 ? departure : undefined;
  let anchor: QuadrupedHoofTrackAnchor = prepareAnchorQuadrupedHoofTrack(
    rest[4]!,
    standing === undefined
      ? current
      : { ...current, landed: standing, travel: 0 },
    under,
    worldAnchors,
    footing,
    clear,
  );

  for (let index: number = first; index <= last; index++) {
    const coming: number = strides.landing(limb, index + 1);
    const liftOff: number =
      standing !== undefined && index === first
        ? Math.max(-phase, current.duty)
        : current.duty;
    const spansSwing: boolean =
      liftOff < coming - phase && strides.total - phase >= liftOff;
    const next: IQuadrupedHoofTrackStance | undefined =
      spansSwing || index < last
        ? track.stance(coming, strides.strideOf(index + 1), fore)
        : undefined;
    const arrival: QuadrupedHoofTrackAnchor | undefined =
      next === undefined
        ? undefined
        : prepareAnchorQuadrupedHoofTrack(
            rest[4]!,
            next,
            under,
            worldAnchors,
            footing,
            clear,
          );
    stances.push({
      phase,
      liftOff,
      planted: prepareTargetQuadrupedHoofTrack(anchor, undefined, footing),
      swing:
        spansSwing && next !== undefined && arrival !== undefined
          ? prepareSwing(
              current,
              phase,
              coming,
              liftOff,
              index,
              anchor,
              next,
              arrival,
            )
          : undefined,
    });
    if (next !== undefined && arrival !== undefined) {
      phase = coming;
      current = next;
      anchor = arrival;
    }
  }
  const after: (phase: number) => number =
    AutoMovieEngineKeyframeSearch.prepareFirstAfter(
      stances.length,
      (index: number): number => stances[index]!.phase,
    );
  const swingAt: (share: number) => AutoMovieArchetypeQuadrupedMotion.ISwingResult =
    prepareSwingQuadrupedMotionArchetype();

  return (
    state: AutoMovieArchetypeTrajectory.IState,
    at: number,
    seconds: number,
  ): IQuadrupedRidePoseGoal => {
    const stance: IQuadrupedSwingGoalStance = stances[after(at) - 1]!;
    const local: number = at - stance.phase;
    const placement: IAutoMovieTransform = state.placement;
    const swing: IQuadrupedSwingGoalSwing | undefined = stance.swing;
    if (swing === undefined || local < stance.liftOff)
      return goal(seconds, {
        ...stance.planted(state, 0),
        lift: 0,
        fold: 0,
        load: 1,
      }, placement);
    const { along, rise }: AutoMovieArchetypeQuadrupedMotion.ISwingResult =
      swingAt((local - stance.liftOff) / swing.span);
    const going: number = Math.min(1, state.speed / swing.speed);
    const share: number = swing.carried ? 0 : weightQuadrupedSwingChord(along);
    const target: QuadrupedHoofTrackAim = swing.target(state, along, share);
    const obstacleLift: number = typeof swing.obstacleLift === "number"
      ? swing.obstacleLift
      : swing.obstacleLift();
    const demand: IQuadrupedRidePoseGoal = {
      ...target,
      // A hoof no foothold orients trails its cannon through the fold, as the fetlock flexes in swing.
      ...(target.orientation === undefined &&
      target.x === undefined &&
      target.surface === undefined
        ? { trailing: true }
        : {}),
      lift: Math.max(going * swing.height + swing.baseLift, obstacleLift) * rise,
      fold: going * swing.fold * rise,
      load: swing.carried ? 0 : 1 - going * share,
    };
    return swing.carried
      ? tuck(
          demand,
          track.tuckWeight(
            seconds,
            swing.off,
            track.takeoff,
            track.landing,
            swing.on,
            fore,
          ),
        )
      : goal(seconds, demand, placement);
  };

  function prepareSwing(
    support: IQuadrupedHoofTrackStance,
    landed: number,
    coming: number,
    liftOff: number,
    index: number,
    from: QuadrupedHoofTrackAnchor,
    next: IQuadrupedHoofTrackStance,
    to: QuadrupedHoofTrackAnchor,
  ): IQuadrupedSwingGoalSwing {
    const stride: AutoMovieArchetypeQuadrupedGait.Gait = strides.strideOf(
      index,
    ).gait;
    const gait: AutoMovieArchetypeQuadrupedGait.IGait =
      ofQuadrupedGaitArchetype(species, stride);
    const height: number =
      gait.elevation === undefined
        ? gait.lift[end] * track.withers
        : elevationQuadrupedHoofTrack(rest, gait.elevation, fore);
    const carried: boolean = carriesEquineFlightClock(
      flight,
      landed + support.duty,
      coming,
    );
    const off: number = support.release;
    const on: number = next.touchdown;
    const aim: QuadrupedHoofTrackTarget =
      prepareTargetQuadrupedHoofTrack(from, to, footing);
    const covered: boolean = from.kind !== "uncovered" && to.kind !== "uncovered";
    let target: QuadrupedHoofTrackTarget = aim;
    if (carried && covered) {
      const prepareCarried = (): QuadrupedHoofTrackTarget =>
        prepareSwingEquineFlightClock(aim, track.shown(off), track.shown(on));
      target = track.liveLean
        ? (state: AutoMovieArchetypeTrajectory.IState, amount: number): QuadrupedHoofTrackAim =>
            prepareCarried()(state, amount)
        : prepareCarried();
    }
    const clearance: (() => number) | undefined =
      !carried && covered ? crossings?.(aim, off, on) : undefined;
    const obstacleLift: IQuadrupedSwingGoalSwing["obstacleLift"] =
      clearance === undefined ? 0 : track.liveLean ? clearance : clearance();
    return {
      span: coming - landed - liftOff,
      target,
      obstacleLift,
      baseLift,
      height,
      fold: gait.fold[end],
      speed: rangeQuadrupedGaitArchetype(species, stride, track.withers).minimum,
      carried,
      off,
      on,
    };
  }
}

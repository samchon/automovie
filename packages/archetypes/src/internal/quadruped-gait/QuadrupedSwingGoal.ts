import { AutoMovieEngineKeyframeSearch } from "@automovie/engine";
import type {
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieArchetypeTrajectory } from "../../core/AutoMovieArchetypeTrajectory";
import type { AutoMovieArchetypeQuadruped } from "../../animals/AutoMovieArchetypeQuadruped";
import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";
import type { AutoMovieArchetypeQuadrupedFooting } from "../../animals/AutoMovieArchetypeQuadrupedFooting";
import { AutoMovieArchetypeQuadrupedGait } from "../../animals/AutoMovieArchetypeQuadrupedGait";
import { AutoMovieArchetypeQuadrupedMotion } from "../../animals/AutoMovieArchetypeQuadrupedMotion";
import { EquineFlightClock } from "../equine-flight/EquineFlightClock";
import type { EquineFootwork } from "../equine-footing/EquineFootwork";
import type { EquineJump } from "../equine-flight/EquineJump";
import type { EquineTuck } from "../equine-footing/EquineTuck";
import { QuadrupedHoofTrack } from "./QuadrupedHoofTrack";
import type { QuadrupedPoleSwing } from "./QuadrupedPoleSwing";
import type { QuadrupedRidePose } from "../quadruped-placement/QuadrupedRidePose";
import type { QuadrupedStridePlan } from "./QuadrupedStridePlan";
import { QuadrupedSwingChord } from "./QuadrupedSwingChord";

/*
 * Prepare the fixed footholds, swing endpoints and obstacle clearance of one
 * limb before its ride is read. Read the committed stance by phase, then
 * apply the body's live placement and speed to its prepared goal.
 */
export namespace QuadrupedSwingGoal {
  export type Read = (
    state: AutoMovieArchetypeTrajectory.IState,
    phase: number,
    seconds: number,
  ) => QuadrupedRidePose.IGoal;

  export function prepare(track: ITrack, input: ILimb): Read {
    const { limb, rest, clear, crossings, goal, tuck }: ILimb = input;
    const { species, strides, departure, worldAnchors, flight }: ITrack = track;
    const footing: AutoMovieArchetypeQuadrupedFooting.IPlan | undefined =
      track.trial ? undefined : track.ground;
    const baseLift: number = track.ground?.swingLift ?? 0;
    const fore: boolean = limb.endsWith("Fore");
    const end: keyof AutoMovieArchetypeQuadrupedGait.IGait["lift"] =
      fore ? "fore" : "hind";
    const under: number = rest[0]!.z + rest[4]!.z - rest[3]!.z;
    const first: number = strides.latest(limb, 0);
    const last: number = strides.latest(limb, strides.total);
    const stances: IStance[] = [];
    let phase: number = strides.landing(limb, first);
    let current: QuadrupedHoofTrack.IStance =
      track.stance(phase, strides.strideOf(first), fore);
    const standing: boolean = departure !== undefined && phase <= 0;
    let anchor: QuadrupedHoofTrack.Anchor = QuadrupedHoofTrack.prepareAnchor(
      rest[4]!,
      standing ? { ...current, landed: departure!, travel: 0 } : current,
      under,
      worldAnchors,
      footing,
      clear,
    );

    for (let index: number = first; index <= last; index++) {
      const coming: number = strides.landing(limb, index + 1);
      const liftOff: number =
        standing && index === first
          ? Math.max(-phase, current.duty)
          : current.duty;
      const spansSwing: boolean =
        liftOff < coming - phase && strides.total - phase >= liftOff;
      const next: QuadrupedHoofTrack.IStance | undefined =
        spansSwing || index < last
          ? track.stance(coming, strides.strideOf(index + 1), fore)
          : undefined;
      const arrival: QuadrupedHoofTrack.Anchor | undefined =
        next === undefined
          ? undefined
          : QuadrupedHoofTrack.prepareAnchor(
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
        planted: QuadrupedHoofTrack.prepareTarget(anchor, undefined, footing),
        swing: spansSwing
          ? prepareSwing(
              current,
              phase,
              coming,
              liftOff,
              index,
              anchor,
              next!,
              arrival!,
            )
          : undefined,
      });
      if (next !== undefined) {
        phase = coming;
        current = next;
        anchor = arrival!;
      }
    }
    const after: (phase: number) => number =
      AutoMovieEngineKeyframeSearch.prepareFirstAfter(
        stances.length,
        (index: number): number => stances[index]!.phase,
      );
    const swingAt: (share: number) => AutoMovieArchetypeQuadrupedMotion.ISwingResult =
      AutoMovieArchetypeQuadrupedMotion.prepareSwing();

    return (
      state: AutoMovieArchetypeTrajectory.IState,
      at: number,
      seconds: number,
    ): QuadrupedRidePose.IGoal => {
      const stance: IStance = stances[after(at) - 1]!;
      const local: number = at - stance.phase;
      const placement: IAutoMovieTransform = state.placement;
      const swing: ISwing | undefined = stance.swing;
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
      const share: number = swing.carried
        ? 0
        : QuadrupedSwingChord.weight(along);
      const target: QuadrupedHoofTrack.Aim = swing.target(state, along, share);
      const obstacleLift: number = typeof swing.obstacleLift === "number"
        ? swing.obstacleLift
        : swing.obstacleLift();
      const demand: QuadrupedRidePose.IGoal = {
        ...target,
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
      support: QuadrupedHoofTrack.IStance,
      landed: number,
      coming: number,
      liftOff: number,
      index: number,
      from: QuadrupedHoofTrack.Anchor,
      next: QuadrupedHoofTrack.IStance,
      to: QuadrupedHoofTrack.Anchor,
    ): ISwing {
      const stride: AutoMovieArchetypeQuadrupedGait.Gait = strides.strideOf(
        index,
      ).gait;
      const gait: AutoMovieArchetypeQuadrupedGait.IGait =
        AutoMovieArchetypeQuadrupedGait.of(species, stride);
      const height: number =
        gait.elevation === undefined
          ? gait.lift[end] * track.withers
          : QuadrupedHoofTrack.elevation(rest, gait.elevation, fore);
      const carried: boolean = EquineFlightClock.carries(
        flight,
        landed + support.duty,
        coming,
      );
      const off: number = support.release;
      const on: number = next.touchdown;
      const aim: QuadrupedHoofTrack.Target =
        QuadrupedHoofTrack.prepareTarget(from, to, footing);
      const covered: boolean = from.kind !== "uncovered" && to.kind !== "uncovered";
      let target: QuadrupedHoofTrack.Target = aim;
      if (carried && covered) {
        const prepare = (): QuadrupedHoofTrack.Target =>
          EquineFlightClock.prepareSwing(
            aim,
            track.shown(off),
            track.shown(on),
          );
        target = track.liveLean
          ? (state: AutoMovieArchetypeTrajectory.IState, amount: number): QuadrupedHoofTrack.Aim =>
              prepare()(state, amount)
          : prepare();
      }
      const clearance: (() => number) | undefined =
        !carried && covered ? crossings?.(aim, off, on) : undefined;
      const obstacleLift: ISwing["obstacleLift"] =
        clearance === undefined ? 0 : track.liveLean ? clearance : clearance();
      return {
        span: coming - landed - liftOff,
        target,
        obstacleLift,
        baseLift,
        height,
        fold: gait.fold[end],
        speed: AutoMovieArchetypeQuadrupedGait.range(species, stride, track.withers).minimum,
        carried,
        off,
        on,
      };
    }
  }

  interface ITrack {
    species: AutoMovieArchetypeQuadruped.ISpecies;
    withers: number;
    strides: QuadrupedStridePlan.IPlan;
    stance: ReturnType<typeof QuadrupedHoofTrack.stances>;
    departure: AutoMovieArchetypeTrajectory.IState | undefined;
    worldAnchors: boolean;
    ground: AutoMovieArchetypeQuadrupedFooting.IPlan | undefined;
    trial: boolean;
    flight: EquineJump.IFlight | undefined;
    takeoff: number;
    landing: number;
    shown: (seconds: number) => AutoMovieArchetypeTrajectory.IState;
    liveLean: boolean;
    tuckWeight: ReturnType<typeof EquineTuck.prepareWeight>;
  }

  interface ILimb {
    limb: AutoMovieArchetypeQuadrupedBody.Limb;
    rest: readonly IAutoMovieVector3[];
    clear: (point: IAutoMovieVector3) => IAutoMovieVector3;
    crossings: QuadrupedPoleSwing.Crossings | undefined;
    goal: EquineFootwork.LimbGoal;
    tuck: EquineTuck.IFores[AutoMovieArchetypeQuadrupedBody.Limb];
  }

  interface IStance {
    phase: number;
    liftOff: number;
    planted: QuadrupedHoofTrack.Target;
    swing: ISwing | undefined;
  }

  interface ISwing {
    span: number;
    target: QuadrupedHoofTrack.Target;
    obstacleLift: number | (() => number);
    baseLift: number;
    height: number;
    fold: number;
    speed: number;
    carried: boolean;
    off: number;
    on: number;
  }
}

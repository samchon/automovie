import { AutoMovieEngineMath, AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieVector3,
} from "@automovie/interface";
import { prepareStaggerPendulumTrajectories } from "../prepareStaggerPendulumTrajectories";
import { prepareStaggerTransfer } from "../prepareStaggerTransfer";
import { prepareNearestStaggerBearing } from "../stagger-nearest/prepareNearestStaggerBearing";
import type { IStaggerPendulumEntry } from "../stagger-pendulum-entry/IStaggerPendulumEntry";
import type { IStaggerRecoveryPhase } from "../stagger-recover/IStaggerRecoveryPhase";
import type { IStaggerRecoveryPhaseState } from "../stagger-recover/IStaggerRecoveryPhaseState";
import type { IStaggerRecoveryState } from "../stagger-recover/IStaggerRecoveryState";
import type {
  IStaggerRecoveryTrajectories,
} from "../stagger-recover/IStaggerRecoveryTrajectories";
import type { OfEntryItem } from "./OfEntryItem";
import type { StaggerPendulum } from "../StaggerPendulum";
import { projectStaggerVectorToFloor } from "./projectStaggerVectorToFloor";

/**
 * Prepare one push's pendulum on its entry's fixed geometry.
 * Parameter body: The body.
 * Parameter entry: The posture the push meets.
 * Parameter push: The push's horizontal unit direction, world.
 * Parameter fixed: The entry's geometry (`staggerPendulumEntry.prepare`) for
 * this same body and entry, shared by every speed one search probes.
 * Returns: The pendulum, whose operations read and advance a state.
 */
export function prepareStaggerPendulum(
  body: IAutoMovieMotionHumanActionContext["body"],
  entry: IAutoMovieMotionHumanActionContext["entry"],
  push: IAutoMovieVector3,
  fixed: IStaggerPendulumEntry,
): StaggerPendulum {
  const { w, centre, soles }: IStaggerPendulumEntry = fixed;
  const inverseFrequency: number = 1 / w;
  const pushed: IAutoMovieVector3 = projectStaggerVectorToFloor(push);
  const hullOf: (points: readonly IAutoMovieVector3[]) => IAutoMovieVector3[] =
    AutoMovieEngineMath.prepareConvexHull2D();

  function start(speed: number): IStaggerRecoveryState {
    return {
      feet: { ...fixed.entered },
      phases: [],
      steps: [],
      s: { x: 0, y: 0, z: 0 },
      v: AutoMovieEngineVector3.scale(pushed, speed),
      t: 0,
    };
  }
  function xi(state: IStaggerRecoveryState): IAutoMovieVector3 {
    return AutoMovieEngineVector3.add(
      state.s,
      AutoMovieEngineVector3.scale(state.v, inverseFrequency),
    );
  }

  // The actual centre-relative soles of the bearing feet.
  function bearing(
    state: IStaggerRecoveryState,
    sides: readonly AutoMovieHumanSide[],
  ): IAutoMovieVector3[] {
    return hullOf(
      sides.flatMap((side: AutoMovieHumanSide): IAutoMovieVector3[] =>
        soles[side](state.feet[side]).map(
          (q: IAutoMovieVector3): IAutoMovieVector3 =>
            projectStaggerVectorToFloor(AutoMovieEngineVector3.subtract(q, centre)),
        ),
      ),
    );
  }
  function captured(state: IStaggerRecoveryState): boolean {
    const base: IAutoMovieVector3[] = bearing(state, ["left", "right"]);
    return (
      base.length >= 3 && AutoMovieEngineMath.preparePointInHull(base)(xi(state))
    );
  }
  function pressure(state: IStaggerRecoveryState): IAutoMovieVector3 {
    const last: IStaggerRecoveryPhase | undefined = state.phases.at(-1);
    return last === undefined
      ? prepareNearestStaggerBearing(bearing(state, ["left", "right"]))(xi(state))
      : last.p;
  }
  function prepareHeld({ p, s, v }: IStaggerRecoveryPhaseState): IStaggerRecoveryPhase["read"] {
    const offset: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(s, p);
    return (t: number): IStaggerRecoveryPhaseState => {
      const ch: number = Math.cosh(w * t);
      const sh: number = Math.sinh(w * t);
      return {
        p,
        s: AutoMovieEngineVector3.add(
          AutoMovieEngineVector3.add(
            p,
            AutoMovieEngineVector3.scale(offset, ch),
          ),
          AutoMovieEngineVector3.scale(v, sh / w),
        ),
        v: AutoMovieEngineVector3.add(
          AutoMovieEngineVector3.scale(offset, w * sh),
          AutoMovieEngineVector3.scale(v, ch),
        ),
      };
    };
  }
  function advance(
    state: IStaggerRecoveryState,
    p: IAutoMovieVector3,
    duration: number,
  ): IStaggerRecoveryState {
    const read: IStaggerRecoveryPhase["read"] = prepareHeld({
      p,
      s: state.s,
      v: state.v,
    });
    const end: IStaggerRecoveryPhaseState = read(duration);
    return {
      feet: state.feet,
      phases: [...state.phases, { start: state.t, p, read }],
      steps: state.steps,
      s: end.s,
      v: end.v,
      t: state.t + duration,
    };
  }
  function hold(
    state: IStaggerRecoveryState,
    duration: number,
  ): IStaggerRecoveryState {
    return advance(state, pressure(state), duration);
  }
  function bear(
    state: IStaggerRecoveryState,
    sides: readonly AutoMovieHumanSide[],
    duration: number,
  ): IStaggerRecoveryState {
    return advance(
      state,
      prepareNearestStaggerBearing(bearing(state, sides))(xi(state)),
      duration,
    );
  }
  function transfer(
    state: IStaggerRecoveryState,
    stance: AutoMovieHumanSide,
    duration: number,
  ): IStaggerRecoveryState {
    // It leaves from where the centre of pressure stands, so the weight
    // reaches a foot that has just landed over this transfer, its loading,
    // and never at its touch-down.
    const p0: IAutoMovieVector3 = pressure(state);

    // It ends where the swing holds it: the stance foot's point nearest the
    // extrapolated centre of mass at the shift's end, the fixed point of a
    // contraction.
    const nearest: ReturnType<typeof prepareNearestStaggerBearing> =
      prepareNearestStaggerBearing(bearing(state, [stance]));
    const lifted = (q: IAutoMovieVector3): IAutoMovieVector3 => {
      const end: ReturnType<ReturnType<typeof prepareStaggerTransfer>> =
        prepareStaggerTransfer(
          { p: p0, s: state.s, v: state.v },
          q,
          duration,
          w,
        )(duration);
      return AutoMovieEngineVector3.add(
        end.s,
        AutoMovieEngineVector3.scale(end.v, inverseFrequency),
      );
    };
    let p1: IAutoMovieVector3 = nearest(xi(state));
    for (let k: number = 0; k < PASSES; k++) {
      const next: IAutoMovieVector3 = nearest(lifted(p1));
      const moved: number = AutoMovieEngineVector3.distance(next, p1);
      p1 = next;
      if (moved <= FIXED) break;
    }

    // One span in closed form over the whole shift (`staggerTransfer`).
    const shift: ReturnType<typeof prepareStaggerTransfer> =
      prepareStaggerTransfer(
        { p: p0, s: state.s, v: state.v },
        p1,
        duration,
        w,
      );
    const end: IStaggerRecoveryPhaseState = shift(duration);
    const rest: IStaggerRecoveryPhase["read"] = prepareHeld(end);
    return {
      feet: state.feet,
      phases: [
        ...state.phases,
        {
          start: state.t,
          p: p1,
          read: (t: number): IStaggerRecoveryPhaseState =>
            t < duration
              ? shift(t)
              : t === duration
                ? { ...end, s: { ...end.s } }
                : rest(t - duration),
        },
      ],
      steps: state.steps,
      s: end.s,
      v: end.v,
      t: state.t + duration,
    };
  }
  function loaded(
    state: IStaggerRecoveryState,
    duration: number,
  ): IAutoMovieVector3 {
    const p0: IAutoMovieVector3 = pressure(state);
    const xiAt = (q: IAutoMovieVector3): IAutoMovieVector3 => {
      const end: ReturnType<ReturnType<typeof prepareStaggerTransfer>> =
        prepareStaggerTransfer(
          { p: p0, s: state.s, v: state.v },
          q,
          duration,
          w,
        )(duration);
      return projectStaggerVectorToFloor(
        AutoMovieEngineVector3.add(
          end.s,
          AutoMovieEngineVector3.scale(end.v, inverseFrequency),
        ),
      );
    };
    const a: IAutoMovieVector3 = xiAt({ x: 0, y: 0, z: 0 });
    const c: number = xiAt({ x: 1, y: 0, z: 0 }).x - a.x;
    return AutoMovieEngineVector3.scale(a, 1 / (1 - c));
  }
  function bound(
    direction: IAutoMovieVector3,
    of: Readonly<Record<OfEntryItem, number>>,
  ): number {
    const length: number = AutoMovieEngineVector3.length(direction);
    if (length <= 0) return of.side;
    const ahead: number =
      AutoMovieEngineVector3.dot(direction, fixed.forward) / length;
    const aside: number =
      AutoMovieEngineVector3.dot(direction, fixed.across) / length;
    const along: number = ahead >= 0 ? of.forward : of.backward;
    return 1 / Math.sqrt((ahead / along) ** 2 + (aside / of.side) ** 2);
  }
  return {
    ...fixed,
    body,
    entry,
    push,
    start,
    xi,
    bearing,
    captured,
    bear,
    pressure,
    transfer,
    loaded,
    hold,
    advance,
    trajectories: (
      state: IStaggerRecoveryState,
    ): IStaggerRecoveryTrajectories =>
      prepareStaggerPendulumTrajectories(state.phases, w, centre),
    bound,
  };
}

/*
 * How near, metres, a weight shift's end comes to its fixed point
 * (`transfer`): a nanometre, far under any displayed length.
 */
const FIXED: number = 1e-9;

/*
 * The most passes of a weight shift's fixed point (`transfer`): at a
 * contraction under 0.3 a pass, 64 passes leave 3e-34 of the first error, so
 * the bound only guards a degenerate span.
 */
const PASSES: number = 64;

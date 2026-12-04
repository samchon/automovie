import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieVector3,
} from "@automovie/interface";
import type { IStaggerPendulumEntry } from "./stagger-pendulum-entry/IStaggerPendulumEntry";
import type { IStaggerRecoveryState } from "./stagger-recover/IStaggerRecoveryState";
import type {
  IStaggerRecoveryTrajectories,
} from "./stagger-recover/IStaggerRecoveryTrajectories";
import type { OfEntryItem } from "./stagger-pendulum/OfEntryItem";

/**
 * A pushed body's centre of mass over the floor as Hof's inverted pendulum
 * (Hof, Gazendam and Sinke 2005; Hof 2008), with the feet and the steps that
 * bear it: the state a recovery's steps advance (`staggerRecover`).
 *
 * The travel `s` and the velocity `v` are horizontal, from the entry's centre
 * of mass; the extrapolated centre of mass is `s + v / omega`. Each span holds
 * a centre of pressure, as near the extrapolated centre of mass as the bearing
 * feet reach, and is integrated in closed form; the spans are kept as phases
 * the trajectories read.
 *
 * The entry's fixed geometry (`staggerPendulumEntry.prepare`: the centre, root,
 * heading, feet and soles' extents) is read once per search and shared by every
 * speed and foot order it probes. The pendulum prepared on it holds what a push
 * fixes and reads and advances a state (`staggerRecover.IState`) that each
 * operation takes and returns whole, so no state stays in the pendulum.
 */
export interface StaggerPendulum extends IStaggerPendulumEntry {
  /*
   * The body.
   */
  readonly body: IAutoMovieMotionHumanActionContext["body"];

  /*
   * The posture the push meets.
   */
  readonly entry: IAutoMovieMotionHumanActionContext["entry"];

  /*
   * The push's horizontal unit direction, world.
   */
  readonly push: IAutoMovieVector3;

  /*
   * The state of the push at its start: the feet as the entry stands them, no
   * spans or steps, no travel, the centre of mass's speed after the blow along
   * the push, and no second gone.
   * Parameter speed: The centre of mass's speed after the blow, m/s.
   */
  readonly start: (speed: number) => IStaggerRecoveryState;

  /*
   * The extrapolated centre of mass, from the entry's centre of mass.
   */
  readonly xi: (state: IStaggerRecoveryState) => IAutoMovieVector3;

  /*
   * The bearing feet's convex outline from the entry's centre of mass.
   */
  readonly bearing: (
    state: IStaggerRecoveryState,
    sides: readonly AutoMovieHumanSide[],
  ) => IAutoMovieVector3[];

  /*
   * Whether xi lies inside both feet's base, Koolen's zero-step capture region.
   */
  readonly captured: (state: IStaggerRecoveryState) => boolean;

  /*
   * A span of the pendulum: the centre of pressure as near the extrapolated
   * centre of mass as the bearing feet reach (on it, which holds it, or at the
   * nearest point of their outline).
   */
  readonly bear: (
    state: IStaggerRecoveryState,
    sides: readonly AutoMovieHumanSide[],
    duration: number,
  ) => IStaggerRecoveryState;

  /*
   * The centre of pressure where the last span left it, from the entry's centre
   * of mass: a weight shift's end, or a held span's point; before any span, the
   * point of both feet's outline nearest the extrapolated centre of mass, where
   * the push's first span holds it.
   */
  readonly pressure: (state: IStaggerRecoveryState) => IAutoMovieVector3;

  /*
   * The weight's transfer onto the stance foot before a step: a foot cannot
   * leave the floor bearing weight, nor bear it as it touches down, so the
   * centre of pressure travels from where it stands onto the stance foot's
   * outline by lift-off, loading a foot that has just landed and unloading the
   * one about to leave, over the measured weight-transfer phase (Cyr, Moglo and
   * Smeesters 2005), on a minimum-jerk trajectory (the model's choice; no source
   * gives the trace of a reactive step's), the pendulum integrated under it
   * exactly in one span (`staggerTransfer`).
   *
   * The trajectory ends where the swing that follows holds the centre of pressure,
   * the stance foot's point nearest the extrapolated centre of mass at lift-off
   * (`hold`), so the pressure runs on without a jump from the weight shift into
   * the swing, as it does from the touch-down into the next shift: it moves
   * continuously under the feet, rolling onto the stance foot and shifting
   * between the feet over double support, as the extrapolated centre of mass's
   * stepping models have it (Hof 2008, Hum Mov Sci 27:112). The end is the
   * fixed point of that rule: the extrapolated centre of mass at lift-off is
   * affine in the end, `a + c q` with one scalar `c` of magnitude under one
   * (the end acts through the span's trajectory, `|c| = omega * integral of
   * e^(omega (T - t)) s(t / T) dt` over the span, under 0.3 at the measured 138
   * ms), and the projection onto the convex outline does not expand distances,
   * so the rule contracts and is iterated to `FIXED`.
   */
  readonly transfer: (
    state: IStaggerRecoveryState,
    stance: AutoMovieHumanSide,
    duration: number,
  ) => IStaggerRecoveryState;

  /*
   * Where a landing foot must take the centre of pressure for the body to be
   * held there once it has taken the weight: the point the extrapolated centre
   * of mass reaches at the end of a weight shift onto it, the shift running
   * from where the pressure stands (`pressure`) over `duration`. A foot takes no
   * weight as it touches down, so the extrapolated centre of mass runs on over
   * its loading, and a capture step aims where it will be then, the divergent
   * component's continuous double support (Englsberger, Ott and Albu-Schaffer
   * 2015, IEEE Trans Robot 31:355). The extrapolated centre of mass at the
   * shift's end is affine in its target, `a + c q` with one scalar `c`
   * (`transfer`), so the point is `a / (1 - c)` in closed form.
   * Parameter duration: The weight shift's span.
   * Returns: The point, from the entry's centre of mass, on the floor.
   */
  readonly loaded: (
    state: IStaggerRecoveryState,
    duration: number,
  ) => IAutoMovieVector3;

  /*
   * The pendulum over a span with its centre of pressure held where the last
   * span left it (`pressure`): a swing's, on the stance foot where the weight
   * shift put it.
   */
  readonly hold: (
    state: IStaggerRecoveryState,
    duration: number,
  ) => IStaggerRecoveryState;

  /*
   * The pendulum over a span with its centre of pressure held.
   */
  readonly advance: (
    state: IStaggerRecoveryState,
    p: IAutoMovieVector3,
    duration: number,
  ) => IStaggerRecoveryState;

  /*
   * The state's spans as world-metre, action-local-second trajectory readers.
   */
  readonly trajectories: (
    state: IStaggerRecoveryState,
  ) => IStaggerRecoveryTrajectories;

  /*
   * A step's measured bound in its direction from the performer's heading:
   * between the forward, sideways and backward values on an ellipse.
   */
  readonly bound: (
    direction: IAutoMovieVector3,
    of: Readonly<Record<OfEntryItem, number>>,
  ) => number;
}

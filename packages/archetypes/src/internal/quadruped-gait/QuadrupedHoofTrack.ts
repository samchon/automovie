import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieGaitTable,
  IAutoMovieQuaternion,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeRefusal } from "../../core/AutoMovieArchetypeRefusal";
import type { AutoMovieArchetypeTrajectory } from "../../core/AutoMovieArchetypeTrajectory";
import type { AutoMovieArchetypeQuadrupedFooting } from "../../animals/AutoMovieArchetypeQuadrupedFooting";
import type { AutoMovieArchetypeQuadrupedGait } from "../../animals/AutoMovieArchetypeQuadrupedGait";
import type { QuadrupedRidePose } from "../quadruped-placement/QuadrupedRidePose";
import type { QuadrupedStridePlan } from "./QuadrupedStridePlan";
import { QuadrupedSwingChord } from "./QuadrupedSwingChord";

/*
 * One hoof's anchored position and orientation through a turn or grounded
 * departure.
 */
export namespace QuadrupedHoofTrack {
  /*
   * A committed stance, before it is converted into a world footprint.
   */
  export interface IStance {
    /*
     * Fraction of a stride between this hoof's landing and lifting.
     */
    duty: number;
    /** Film second when the hoof lands. */
    touchdown: number;
    /** Film second when the stance releases. */
    release: number;
    /*
     * Body state at touchdown, including its rigid world placement.
     */
    landed: AutoMovieArchetypeTrajectory.IState;
    /*
     * Signed metres the body travels over the entire stance.
     */
    travel: number;

    /*
     * Body placement at release, read when the body heading departs from the
     * travel heading; the hoof is then centred between its neutral points at
     * landing and release.
     */
    lifted?: IAutoMovieTransform;

    /*
     * The body-frame shift of a crossing leg's stance in a two-track figure;
     * absent elsewhere.
     */
    across?: ICross;
  }

  /*
   * The sideways shift a two-track figure gives the stances of the legs away
   * from its movement.
   */
  export interface ICross {
    /*
     * The body-frame side the figure moves toward: +1 for +x (left), -1 for -x
     * (right).
     */
    toward: number;
    /*
     * Metres the crossing hoof's neutral point moves toward that side,
     * nonnegative.
     */
    shift: number;
  }

  /*
   * Read a stance's crossover from its landing and release seconds, its signed
   * travel and its end.
   */
  export type Crossing = (
    start: number,
    end: number,
    travel: number,
    fore: boolean,
  ) => ICross | undefined;

  /*
   * Read a stance from the admitted trajectory and its gait clock.
   */
  export function stances(
    plan: AutoMovieArchetypeTrajectory.IPlan,
    timeAt: (phase: number) => number,
    body?: (
      state: AutoMovieArchetypeTrajectory.IState,
      t: number,
      fore: boolean,
    ) => IAutoMovieTransform,
    crossing?: Crossing,
  ): (
    phase: number,
    stride: QuadrupedStridePlan.IPreparedStride,
    fore: boolean,
  ) => IStance {
    return (
      phase: number,
      stride: QuadrupedStridePlan.IPreparedStride,
      fore: boolean,
    ): IStance => {
      const t: number = timeAt(phase);
      const route: AutoMovieArchetypeTrajectory.IState = onward(plan, t);
      const timing: AutoMovieArchetypeQuadrupedGait.ITiming = stride.timing(t);
      const observed: number = fore
        ? timing.duty
        : (timing.hindDuty ?? timing.duty);
      const duty: number = stride.reinBack ? Math.max(0.5, observed) : observed;
      const release: number = timeAt(phase + duty);
      const released: AutoMovieArchetypeTrajectory.IState = onward(
        plan,
        release,
      );
      const travel: number = released.progress - route.progress;
      if (body === undefined)
        return { duty, touchdown: t, release, landed: route, travel };
      const across: ICross | undefined = crossing?.(t, release, travel, fore);
      return {
        duty,
        touchdown: t,
        release,
        landed: { ...route, placement: body(route, t, fore) },
        travel,
        lifted: body(released, release, fore),
        ...(across === undefined ? {} : { across }),
      };
    };
  }

  /*
   * The trajectory state at a second, continued past its end at its final velocity:
   * a horse at speed at the last mark runs on, so a footfall after the end
   * lands where the run carries it; a trajectory ending at a halt stays where it
   * stopped.
   * Parameter plan: The trajectory plan.
   * Parameter t: The film second.
   * Returns: The state.
   */
  export function onward(
    plan: AutoMovieArchetypeTrajectory.IPlan,
    t: number,
  ): AutoMovieArchetypeTrajectory.IState {
    if (t <= plan.end) return plan.at(t);
    const last: AutoMovieArchetypeTrajectory.IState = plan.at(plan.end);
    const over: number = (t - plan.end) * last.speed;
    if (over <= 0) return last;
    return {
      ...last,
      progress: last.progress + over,
      distance: last.distance + over,
      placement: {
        ...last.placement,
        translation: AutoMovieEngineVector3.add(
          last.placement.translation,
          AutoMovieEngineVector3.scale(
            AutoMovieEngineQuaternion.rotateVector(last.placement.rotation, {
              x: 0,
              y: 0,
              z: 1,
            }),
            over,
          ),
        ),
      },
    };
  }

  /*
   * The swing height of a landmark gait: the toe raised to its coordinate along
   * the neutral cannon, measured above the neutral hoof endpoint.
   * Parameter chain: The limb's neutral joint points, model metres, from the top
   * joint to the hoof endpoint.
   * Parameter landmark: The gait's landmark elevation.
   * Parameter fore: Whether the limb is a fore.
   * Returns: Metres of swing clearance.
   */
  export function elevation(
    chain: readonly IAutoMovieVector3[],
    landmark: IAutoMovieGaitTable.IPair,
    fore: boolean,
  ): number {
    const share: number = fore ? landmark.fore : landmark.hind;
    return chain[3]!.y + share * (chain[2]!.y - chain[3]!.y) - chain[4]!.y;
  }
  /*
   * The world point a stance plants its hoof at.
   * Parameter rest: Neutral hoof endpoint in model metres.
   * Parameter support: The stance.
   * Parameter under: The model fore-aft position the hoof is centred toward: the
   * proximal attachment's less the fetlock's lead on the hoof, so the
   * fetlock, which the limb's reach holds, travels centred under the
   * attachment; the neutral hoof's when absent.
   * Returns: The world footprint before any authored surface is applied.
   */
  export function footprint(
    rest: IAutoMovieVector3,
    support: IStance,
    under: number = rest.z,
  ): IAutoMovieVector3 {
    const reach: number = Math.abs(support.travel) / 2;
    const z: number =
      rest.z + Math.max(-reach, Math.min(reach, under - rest.z));
    // A crossing leg's neutral point moves toward the figure's side; its partner, on that side, keeps its own.
    const x: number =
      support.across !== undefined &&
      Math.sign(rest.x) === -support.across.toward
        ? rest.x + support.across.toward * support.across.shift
        : rest.x;
    if (support.lifted === undefined)
      return AutoMovieArchetypeFrame.point(support.landed.placement, {
        x,
        y: 0,
        z: z + support.travel / 2,
      });
    const neutral: IAutoMovieVector3 = { x, y: 0, z };
    const point: IAutoMovieVector3 = AutoMovieEngineVector3.prepareLerp(
      AutoMovieArchetypeFrame.point(support.landed.placement, neutral),
      AutoMovieArchetypeFrame.point(support.lifted, neutral),
    )(0.5);
    return { ...point, y: support.landed.placement.translation.y };
  }

  /*
   * Admit an optional stationary departure anchor at the trajectory start.
   * Parameter plan: The owned trajectory plan with the initial time and body placement.
   * Parameter requested: The explicit flag for planting the initially neutral
   * hooves.
   * Parameter archetype: Owner printed in the typed trajectory refusal.
   * Returns: The initial trajectory state for holding the neutral footprints, when
   * requested.
   * If the explicit flag or starting speed
   * cannot represent standing.
   */
  export function departure(
    plan: AutoMovieArchetypeTrajectory.IPlan,
    requested: true | undefined,
    archetype: string,
  ): AutoMovieArchetypeTrajectory.IState | undefined {
    if (requested === undefined) return undefined;
    const initial: AutoMovieArchetypeTrajectory.IState = plan.at(plan.when(0));
    if (requested === true && initial.speed === 0) return initial;
    throw new AutoMovieArchetypeRefusal({
      kind: "parameter",
      archetype,
      axis: "startFromStanding",
      value: requested,
      feasible: null,
      reason:
        "standing departure requires a zero-speed start and the explicit true flag",
      fix: "Specify startSpeed 0 with acceleration or omit startFromStanding.",
    });
  }

  export type Anchor = IStraightAnchor | IWorldAnchor | IUncoveredAnchor;

  /** Prepare the committed stance's foothold, including any authored surface. */
  export function prepareAnchor(
    rest: IAutoMovieVector3,
    stance: IStance,
    under: number,
    worldAnchors: boolean,
    footing: AutoMovieArchetypeQuadrupedFooting.IPlan | undefined,
    clear: (point: IAutoMovieVector3) => IAutoMovieVector3,
  ): Anchor {
    if (!worldAnchors && footing === undefined) {
      const reach: number = Math.abs(stance.travel) / 2;
      const local: number =
        rest.z + Math.max(-reach, Math.min(reach, under - rest.z));
      return {
        kind: "straight",
        local,
        progress: stance.landed.progress,
        travel: stance.travel,
      };
    }
    const landed: IAutoMovieTransform = stance.landed.placement;
    const foot: IAutoMovieVector3 = clear(footprint(rest, stance, under));
    let ground: AutoMovieArchetypeQuadrupedFooting.ILanding | undefined;
    try {
      ground = footing?.landing(foot, landed.rotation);
    } catch (error) {
      // Missing terrain refuses when a read actually needs this foothold.
      if (error instanceof AutoMovieArchetypeRefusal)
        return { kind: "uncovered", refusal: error };
      throw error;
    }
    return {
      kind: "world",
      point: ground?.point ?? foot,
      rotation: ground?.rotation ?? landed.rotation,
      landed,
      released: QuadrupedSwingChord.release(stance),
      ground,
    };
  }

  export type Aim = Pick<QuadrupedRidePose.IGoal, "x" | "z" | "orientation" | "surface">;

  export type Target = (
    state: AutoMovieArchetypeTrajectory.IState,
    amount: number,
    share?: number,
  ) => Aim;

  /** Prepare the local aim of a planted hoof or its swing to the next anchor. */
  export function prepareTarget(
    from: Anchor,
    to: Anchor | undefined,
    footing: AutoMovieArchetypeQuadrupedFooting.IPlan | undefined,
  ): Target {
    if (from.kind === "uncovered") return unavailable(from.refusal);
    if (to?.kind === "uncovered") return unavailable(to.refusal);
    if (from.kind === "straight") {
      const planted: number = from.local + from.travel / 2;
      if (to?.kind !== "straight")
        return (state: AutoMovieArchetypeTrajectory.IState): Aim => ({
          z: planted - (state.progress - from.progress),
        });
      const lifting: number = from.progress + from.local + from.travel / 2;
      const landing: number = to.progress + to.local + to.travel / 2;
      const groundTravel: number = landing - lifting;
      const localStart: number = from.local - from.travel / 2;
      const localTravel: number =
        to.local + to.travel / 2 - from.local + from.travel / 2;
      return (
        state: AutoMovieArchetypeTrajectory.IState,
        amount: number,
        share: number = QuadrupedSwingChord.weight(amount),
      ): Aim => ({
        z: QuadrupedSwingChord.blend(
          lifting + groundTravel * amount - state.progress,
          localStart + localTravel * amount,
          share,
        ),
      });
    }

    const next: IWorldAnchor | undefined = to?.kind === "world"
      ? to
      : undefined;
    const path: ReturnType<typeof QuadrupedSwingChord.prepareCarried> | undefined =
      next === undefined
        ? undefined
        : QuadrupedSwingChord.prepareCarried(
            from.point,
            from.released,
            next.point,
            next.landed,
          );
    const turned: ((amount: number) => IAutoMovieQuaternion) | undefined =
      next === undefined
        ? undefined
        : AutoMovieEngineQuaternion.prepareSlerp(from.rotation, next.rotation);
    const fromNormal: IAutoMovieVector3 | undefined = from.ground?.normal;
    const toNormal: IAutoMovieVector3 | undefined = next?.ground?.normal;
    const normalAt: ((amount: number) => IAutoMovieVector3) | undefined =
      fromNormal === undefined || toNormal === undefined
        ? undefined
        : AutoMovieEngineVector3.prepareLerp(fromNormal, toNormal);
    return (state: AutoMovieArchetypeTrajectory.IState, amount: number, share?: number): Aim => {
      const chord: IAutoMovieVector3 = path?.(state.placement, amount, share) ?? from.point;
      // Crests between footholds use the actual height at the moving hoof.
      const beneath: AutoMovieArchetypeQuadrupedFooting.ILanding | undefined =
        path === undefined || footing === undefined
          ? undefined
          : covered(footing, chord, from.landed.rotation);
      const raised: boolean = beneath !== undefined && beneath.point.y > chord.y;
      const world: IAutoMovieVector3 = raised
        ? { ...chord, y: beneath!.point.y }
        : chord;
      const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
        state.placement.rotation,
      );
      const local: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        inverse,
        AutoMovieEngineVector3.subtract(world, state.placement.translation),
      );
      const normal: IAutoMovieVector3 =
        fromNormal === undefined
          ? UP
          : raised
            ? beneath!.normal
            : normalAt === undefined
              ? fromNormal
              : AutoMovieEngineVector3.normalize(normalAt(amount));
      const localNormal: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        inverse,
        normal,
      );
      return {
        x: local.x,
        z: local.z,
        orientation: AutoMovieEngineQuaternion.multiply(inverse, turned?.(amount) ?? from.rotation),
        ...(fromNormal === undefined && localNormal.y === 1
          ? {}
          : { surface: { point: local, normal: localNormal } }),
      };
    };
  }

  /** The fixed foothold for a straight stance. */
  interface IStraightAnchor {
    kind: "straight";
    local: number;
    progress: number;
    travel: number;
  }
  /** The fixed foothold and attitude on a world-anchored stance. */
  interface IWorldAnchor {
    kind: "world";
    point: IAutoMovieVector3;
    rotation: IAutoMovieQuaternion;
    landed: IAutoMovieTransform;
    released: IAutoMovieTransform;
    ground: AutoMovieArchetypeQuadrupedFooting.ILanding | undefined;
  }

  interface IUncoveredAnchor {
    kind: "uncovered";
    refusal: AutoMovieArchetypeRefusal;
  }

  function unavailable(refusal: AutoMovieArchetypeRefusal): Target {
    return (): never => {
      throw refusal;
    };
  }

  /*
   * The authored surface under a point, or none where no plane covers it.
   */
  function covered(
    footing: AutoMovieArchetypeQuadrupedFooting.IPlan,
    point: IAutoMovieVector3,
    rotation: IAutoMovieQuaternion,
  ): AutoMovieArchetypeQuadrupedFooting.ILanding | undefined {
    try {
      return footing.landing(point, rotation);
    } catch (error) {
      if (error instanceof AutoMovieArchetypeRefusal) return undefined;
      throw error;
    }
  }
}

const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

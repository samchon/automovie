import type {
  IAutoMovieCollectPhysicalSupports,
  IAutoMovieContactReceipt,
  IAutoMoviePhysicalRecoveryPolicy,
  IAutoMoviePhysicalRecoveryState,
  IAutoMoviePhysicalSimulationInput,
  IAutoMovieRigidTransform,
  IAutoMovieSamplePhysicalTarget,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineKeyframeSearch } from "../math/AutoMovieEngineKeyframeSearch";
import { AutoMovieEngineQuaternion } from "../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../math/AutoMovieEngineVector3";
import type { AutoMovieEnginePhysicalBalanceTypes } from "./AutoMovieEnginePhysicalBalanceTypes";
import { AutoMovieEnginePhysics } from "./AutoMovieEnginePhysics";
import type { AutoMovieEngineXpbdWorld } from "./AutoMovieEngineXpbdWorld";
import type {
  IAutoMovieEnginePhysicalBinding,
} from "./IAutoMovieEnginePhysicalBinding";
import { AutoMovieEnginePhysicalBalance } from "./AutoMovieEnginePhysicalBalance";

/** The balance phase's inputs. */
export namespace AutoMovieEnginePhysicalWorldBalanceTracking {
  /**
   * Prepare a tracked body's balance (`trackPhysicalWorld`): the authored
   * command the plan phases follow, and the controller's assessment on the
   * body's measured supports.
   *
   * @param fixed The world, the run and its binding, the body and its place.
   * @returns The stage of a cache interval's authored targets, which returns the
   *   reader of one substep's assessment, absent while the root is not dynamic,
   *   the body has no balance or its target no strength. The caller keeps the
   *   assessment's state and its actuation.
   */
  export function prepareTrack(
    fixed: AutoMovieEnginePhysicalWorldBalanceTracking.IFixed,
  ): (
    authoredAt: (
      t: number,
    ) => Readonly<Record<string, IAutoMovieSamplePhysicalTarget.IResult>>,
  ) => (
    moment: AutoMovieEnginePhysicalWorldBalanceTracking.IMoment,
  ) => AutoMovieEnginePhysicalBalance.IAdvanceResult | undefined {
    const { world, input, bound, body, at, dt } = fixed;
    const { balance } = body;
    if (!balance) return () => () => undefined;
    const limbs: IVelocityLimb[] = balance.pattern.limbs.map(
      (
        limb: IAutoMoviePhysicalRecoveryPolicy["pattern"]["limbs"][number],
      ): IVelocityLimb => ({
        bone: limb.bone,
        point: limb.localPoint ?? { x: 0, y: 0, z: 0 },
      }),
    );
    const centerOf: ReturnType<
      typeof AutoMovieEnginePhysics.preparePhysicalAuthoredCenter
    > = AutoMovieEnginePhysics.preparePhysicalAuthoredCenter(body.profile);
    const advance: ReturnType<
      typeof AutoMovieEnginePhysicalBalance.prepareAdvance
    > = AutoMovieEnginePhysicalBalance.prepareAdvance({
      world,
      body: body.id,
      profile: body.profile,
      segments: bound.segments[at]!,
      colliders: bound.colliders,
      policy: balance,
      dt,
      gravity:
        Math.abs(input.gravity.y) *
        (body.mode.kind === "exaggerated" ? body.mode.gravity : 1),
      floor: input.floor,
    });
    const disturbance: ReturnType<typeof prepareDisturbance> =
      prepareDisturbance(input, body);
    return (
      authoredAt: (
        t: number,
      ) => Readonly<Record<string, IAutoMovieSamplePhysicalTarget.IResult>>,
    ): ((
      moment: AutoMovieEnginePhysicalWorldBalanceTracking.IMoment,
    ) => AutoMovieEnginePhysicalBalance.IAdvanceResult | undefined) =>
    (
      moment: AutoMovieEnginePhysicalWorldBalanceTracking.IMoment,
    ): AutoMovieEnginePhysicalBalance.IAdvanceResult | undefined => {
    const { t, target, authoredGoals } = moment;
    // The authored command the plan phases follow where IHMC follows its
    // planner (`physicalAuthoredCapture`): its centre of mass and velocity;
    // their acceleration is the authored velocity differentiated over the
    // controller period, sampled again a substep earlier within the cache
    // interval: a derivative of the input, not a control rule.
    const now: AutoMovieEnginePhysics.IAuthoredCenter = centerOf(authoredGoals);
    const before: AutoMovieEnginePhysics.IAuthoredCenter = centerOf(
      authoredAt(t - dt),
    );
    if (!moment.rootDynamic || !(target.strength > 0)) return undefined;
    return advance({
      contacts: moment.contacts,
      command: {
        center: now.center,
        velocity: now.velocity,
        acceleration: AutoMovieEngineVector3.scale(
          AutoMovieEngineVector3.subtract(now.velocity, before.velocity),
          1 / dt,
        ),
      },
      // The body's recovery state begins with its first tracked substep.
      state: moment.state ?? {
        last: "supported",
        steps: [],
        offsets: Object.create(null),
      },
      targets: Object.fromEntries(
        Object.entries(authoredGoals).map(
          ([bone, goal]: [
            string,
            IAutoMovieSamplePhysicalTarget.IResult,
          ]): [string, IAutoMovieRigidTransform] => [bone, goal.pose],
        ),
      ),
      velocities: Object.fromEntries(
        limbs.map(({ bone, point }): [string, IAutoMovieVector3] => {
          const goal: IAutoMovieSamplePhysicalTarget.IResult =
            authoredGoals[bone]!;
          return [
            bone,
            AutoMovieEngineVector3.add(
              goal.velocity,
              AutoMovieEngineVector3.cross(
                goal.angularVelocity,
                AutoMovieEngineQuaternion.rotateVector(
                  goal.pose.rotation,
                  point,
                ),
              ),
            ),
          ];
        }),
      ),
      unavailable: [
        ...(target.unavailableSupports ?? []),
        ...Object.entries(target.supportStrength ?? {})
          .filter((entry: [string, number]): boolean => entry[1] === 0)
          .map((entry: [string, number]): string => entry[0]),
      ].filter((bone, index, list) => list.indexOf(bone) === index),
      time: t,
      actuation: moment.actuation,
      supports: moment.balanceSupports,
      ...disturbance(t),
    });
    };
  }

  /** What every substep of a body's balance shares. */
  export interface IFixed {
    /** The solver world. */
    world: AutoMovieEngineXpbdWorld;

    /** The run's input. */
    input: IAutoMoviePhysicalSimulationInput.IInput;

    /** The run's binding. */
    bound: IAutoMovieEnginePhysicalBinding;

    /** The body. */
    body: IAutoMoviePhysicalSimulationInput.IBody;

    /** The body's place in the binding. */
    at: number;

    /** The substep, seconds. */
    dt: number;
  }

  /** What the balance phase reads of the substep. */
  export interface IMoment {
    /** The body's recovery state, absent before its first tracked substep. */
    state: Readonly<IAutoMoviePhysicalRecoveryState> | undefined;

    /** The solver's contact receipts. */
    contacts: readonly IAutoMovieContactReceipt[];

    /** The substep's local time, seconds. */
    t: number;

    /** Its sampled target. */
    target: IAutoMoviePhysicalSimulationInput.ITarget;

    /** Its authored goals. */
    authoredGoals: Readonly<
      Record<string, IAutoMovieSamplePhysicalTarget.IResult>
    >;

    /** Whether its root is dynamically owned. */
    rootDynamic: boolean;

    /** The internal actuation's accumulated moments, in profile joint order. */
    actuation: (IAutoMovieVector3 | undefined)[] | undefined;

    /** The balance pattern's measured supports. */
    balanceSupports: IAutoMovieCollectPhysicalSupports.ISupport[];
  }
}

/*
 * Prepare a body's stated pushes: on the substep after one of them, the pushes
 * after it, each its instant and the centre of mass's velocity jump, the impulse
 * over the mass (`preparePhysicalDisturbanceSpan`); a push is applied on its
 * cache interval's first substep, so its effect is first read on the second.
 */
function prepareDisturbance(
  input: IAutoMoviePhysicalSimulationInput.IInput,
  body: IAutoMoviePhysicalSimulationInput.IBody,
): (t: number) => IDisturbanceResult {
  const substeps: number = input.substeps!;
  const rate: number = input.rate * substeps;
  const scale: number =
    (body.mode.kind === "exaggerated" ? body.mode.impulse : 1) /
    body.profile.mass;
  const pushes: IDisturbancePush[] = input.impulses
    .filter(
      (impulse: (typeof input.impulses)[number]): boolean =>
        impulse.body === body.id &&
        AutoMovieEngineVector3.length(impulse.impulse) > 0,
    )
    .map((impulse: (typeof input.impulses)[number]): IDisturbancePush => {
      const tick: number = (impulse.step - 1) * substeps + 2;
      return {
        tick,
        push: {
          seconds: tick / rate,
          velocity: AutoMovieEngineVector3.scale(impulse.impulse, scale),
        },
      };
    });
  const ticks: number[] = pushes
    .map(({ tick }): number => tick)
    .filter((tick: number): boolean => !Number.isNaN(tick))
    .sort((first, second): number => first - second);
  const atOrAfter: (tick: number) => number =
    AutoMovieEngineKeyframeSearch.prepareFirstAtOrAfter(
      ticks.length,
      (index: number): number => ticks[index]!,
    );
  return (t: number): IDisturbanceResult => {
    const tick: number = Math.round(t * rate);
    if (ticks[atOrAfter(tick)] !== tick) return {};
    return {
      disturbance: {
        pushes: pushes
          .filter((push: IDisturbancePush): boolean => push.tick > tick)
          .map(
            ({
              push,
            }: IDisturbancePush): AutoMovieEnginePhysicalBalanceTypes.IPrepareDisturbanceSpanPush =>
              push,
          ),
      },
    };
  };
}

/*
 * A stated push and the substep it is first read on.
 */
interface IDisturbancePush {
  tick: number;
  push: AutoMovieEnginePhysicalBalanceTypes.IPrepareDisturbanceSpanPush;
}

/*
 * A support limb's endpoint bone and its point in that bone.
 */
interface IVelocityLimb {
  bone: string;
  point: IAutoMovieVector3;
}

interface IDisturbanceResultDisturbance {
  pushes: AutoMovieEnginePhysicalBalanceTypes.IPrepareDisturbanceSpanPush[];
}

interface IDisturbanceResult {
  disturbance?: IDisturbanceResultDisturbance;
}

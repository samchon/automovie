import type {
  IAutoMovieAdvancePhysicalBalance,
  IAutoMovieCollectPhysicalSupports,
  IAutoMovieContactReceipt,
  IAutoMovieEntry,
  IAutoMoviePhysicalRecoveryPolicy,
  IAutoMoviePhysicalRecoveryState,
  IAutoMoviePhysicalSimulationInput,
  IAutoMovieRigidTransform,
  IAutoMovieSamplePhysicalTarget,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../math/AutoMovieEngineVector3";
import type { AutoMovieEnginePhysicalBalanceTypes } from "./AutoMovieEnginePhysicalBalanceTypes";
import { AutoMovieEnginePhysics } from "./AutoMovieEnginePhysics";
import type { AutoMovieEngineXpbdWorld } from "./AutoMovieEngineXpbdWorld";
import type {
  IAutoMovieEnginePhysicalBinding,
} from "./IAutoMovieEnginePhysicalBinding";
import { samplePhysicalAuthoredTargets } from "./internal/samplePhysicalAuthoredTargets";
import { AutoMovieEnginePhysicalBalance } from "./AutoMovieEnginePhysicalBalance";

/** The balance phase's inputs. */
export namespace AutoMovieEnginePhysicalWorldBalanceTracking {
  /**
   * Advance a tracked body's balance this substep (`trackPhysicalWorld`): the
   * authored command the plan phases follow, and the controller's assessment on
   * the body's measured supports.
   *
   * @param scope The world, the run and its binding, the body and its supports.
   * @returns The assessment, absent while the root is not dynamic, the body has
   *   no balance or its target no strength.
   */
  export function track(
    scope: AutoMovieEnginePhysicalWorldBalanceTracking.IScope,
  ): IAutoMovieAdvancePhysicalBalance.IResult | undefined {
    const {
      world,
      input,
      bound,
      step,
      recovery,
      contacts,
      seconds,
      dt,
      body,
      target,
      authoredGoals,
      rootDynamic,
      actuation,
      balanceSupports,
    }: AutoMovieEnginePhysicalWorldBalanceTracking.IScope = scope;
    // The authored command the plan phases follow where IHMC follows its
    // planner (`physicalAuthoredCapture`): its centre of mass and velocity;
    // their acceleration is the authored velocity differentiated over the
    // controller period, sampled again a substep earlier within the cache
    // interval: a derivative of the input, not a control rule.
    const authored:
      | NonNullable<Parameters<typeof AutoMovieEnginePhysicalBalance.advance>[0]["command"]>
      | undefined = body.balance
      ? ((): NonNullable<Parameters<typeof AutoMovieEnginePhysicalBalance.advance>[0]["command"]> => {
          const now: AutoMovieEnginePhysics.IAuthoredCenter =
            AutoMovieEnginePhysics.physicalAuthoredCenter(
              body.profile,
              authoredGoals,
            );
          const before: AutoMovieEnginePhysics.IAuthoredCenter =
            AutoMovieEnginePhysics.physicalAuthoredCenter(
              body.profile,
              samplePhysicalAuthoredTargets(
                body,
                target,
                bound,
                step,
                seconds - dt,
                input.rate,
              ),
            );
          return {
            center: now.center,
            velocity: now.velocity,
            acceleration: AutoMovieEngineVector3.scale(
              AutoMovieEngineVector3.subtract(now.velocity, before.velocity),
              1 / dt,
            ),
          };
        })()
      : undefined;
    const tracked: boolean =
      rootDynamic && !!body.balance && target.strength > 0;
    // The body's recovery state begins with its first tracked substep.
    if (tracked && recovery[body.id] === undefined)
      recovery[body.id] = {
        last: "supported",
        steps: [],
        offsets: Object.create(null),
      };
    const assessment: IAutoMovieAdvancePhysicalBalance.IResult | undefined =
      tracked && body.balance
        ? AutoMovieEnginePhysicalBalance.advance({
            world,
            body: body.id,
            profile: body.profile,
            segments: bound.segments[bound.ids.indexOf(body.id)]!,
            colliders: bound.colliders,
            contacts,
            policy: body.balance,
            ...(authored ? { command: authored } : {}),
            state: recovery[body.id]!,
            targets: Object.fromEntries(
              Object.entries(authoredGoals).map(
                ([bone, goal]: [
                  string,
                  IAutoMovieSamplePhysicalTarget.IResult,
                ]): [string, IAutoMovieRigidTransform] => [bone, goal.pose],
              ),
            ),
            velocities: Object.fromEntries(
              body.balance.pattern.limbs.map(
                (
                  limb: IAutoMoviePhysicalRecoveryPolicy["pattern"]["limbs"][number],
                ): [string, IAutoMovieVector3] => {
                  const goal: IAutoMovieSamplePhysicalTarget.IResult =
                    authoredGoals[limb.bone]!;
                  return [
                    limb.bone,
                    AutoMovieEngineVector3.add(
                      goal.velocity,
                      AutoMovieEngineVector3.cross(
                        goal.angularVelocity,
                        AutoMovieEngineQuaternion.rotateVector(
                          goal.pose.rotation,
                          limb.localPoint ?? { x: 0, y: 0, z: 0 },
                        ),
                      ),
                    ),
                  ];
                },
              ),
            ),
            unavailable: [
              ...(target.unavailableSupports ?? []),
              ...Object.entries(target.supportStrength ?? {})
                .filter((entry: [string, number]): boolean => entry[1] === 0)
                .map((entry: [string, number]): string => entry[0]),
            ].filter((bone, index, list) => list.indexOf(bone) === index),
            seconds,
            dt,
            gravity:
              Math.abs(input.gravity.y) *
              (body.mode.kind === "exaggerated" ? body.mode.gravity : 1),
            floor: input.floor,
            actuation,
            supports: balanceSupports,
            ...disturbance(input, body, seconds),
          })
        : undefined;
    return assessment;
  }

  /** What the balance phase reads of the substep. */
  export interface IScope {
    /** The solver world. */
    world: AutoMovieEngineXpbdWorld;

    /** The run's input. */
    input: IAutoMoviePhysicalSimulationInput.IInput;

    /** The run's binding. */
    bound: IAutoMovieEnginePhysicalBinding;

    /** The enclosing cache interval. */
    step: number;

    /** Each body's recovery state, written when a body has none. */
    recovery: Record<string, IAutoMoviePhysicalRecoveryState>;

    /** The solver's contact receipts. */
    contacts: readonly IAutoMovieContactReceipt[];

    /** The substep's local seconds. */
    seconds: number;

    /** The substep, seconds. */
    dt: number;

    /** The body. */
    body: IAutoMoviePhysicalSimulationInput.IBody;

    /** Its sampled target. */
    target: IAutoMoviePhysicalSimulationInput.ITarget;

    /** Its authored goals. */
    authoredGoals: Readonly<
      Record<string, IAutoMovieSamplePhysicalTarget.IResult>
    >;

    /** Whether its root is dynamically owned. */
    rootDynamic: boolean;

    /** The internal actuation's accumulated moments, by joint. */
    actuation: IAutoMovieEntry<string, IAutoMovieVector3>[] | undefined;

    /** The balance pattern's measured supports. */
    balanceSupports: IAutoMovieCollectPhysicalSupports.ISupport[];
  }
}

/*
 * On the substep after one of a body's stated pushes, the pushes after it, each
 * its instant and the centre of mass's velocity jump, the impulse over the mass
 * (`preparePhysicalDisturbanceSpan`); a push is applied on its cache interval's
 * first substep, so its effect is first read on the second.
 */
function disturbance(
  input: IAutoMoviePhysicalSimulationInput.IInput,
  body: IAutoMoviePhysicalSimulationInput.IBody,
  seconds: number,
): IDisturbanceResult {
  const substeps: number = input.substeps!;
  const rate: number = input.rate * substeps;
  const tick: number = Math.round(seconds * rate);
  const scale: number =
    body.mode.kind === "exaggerated" ? body.mode.impulse : 1;
  const pushes = input.impulses.filter(
    (impulse: (typeof input.impulses)[number]): boolean =>
      impulse.body === body.id &&
      AutoMovieEngineVector3.length(impulse.impulse) > 0,
  );
  function read(impulse: (typeof pushes)[number]): number {
    return (impulse.step - 1) * substeps + 2;
  }
  const now = pushes.find(
    (impulse: (typeof pushes)[number]): boolean => read(impulse) === tick,
  );
  if (!now) return {};
  return {
    disturbance: {
      pushes: pushes
        .filter(
          (impulse: (typeof pushes)[number]): boolean => read(impulse) > tick,
        )
        .map((impulse: (typeof pushes)[number]) => ({
          seconds: read(impulse) / rate,
          velocity: AutoMovieEngineVector3.scale(
            impulse.impulse,
            scale / body.profile.mass,
          ),
        })),
    },
  };
}

interface IDisturbanceResultDisturbance {
  pushes: AutoMovieEnginePhysicalBalanceTypes.IPrepareDisturbanceSpanPush[];
}

interface IDisturbanceResult {
  disturbance?: IDisturbanceResultDisturbance;
}

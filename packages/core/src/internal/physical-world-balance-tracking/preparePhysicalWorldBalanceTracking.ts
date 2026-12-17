import type {
  IAutoMoviePhysicalRecoveryPolicy,
  IAutoMovieRigidTransform,
  IAutoMovieSamplePhysicalTarget,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieCorePhysicalBalance } from "../../physics/dynamics/AutoMovieCorePhysicalBalance";
import type { AutoMovieCorePhysics } from "../../physics/dynamics/AutoMovieCorePhysics";
import type { AutoMovieCorePhysicalWorldBalanceTracking } from "../../physics/solver/AutoMovieCorePhysicalWorldBalanceTracking";
import { preparePhysicalBalanceAdvance } from "../physical-balance/preparePhysicalBalanceAdvance";
import { preparePhysicalAuthoredCenter } from "../physical-ownership/preparePhysicalAuthoredCenter";
import { rotateVector } from "../rotation/quaternion";
import { add, cross, scale, subtract } from "../vectors/vector3";
import type { IPhysicalWorldBalanceVelocityLimb } from "./IPhysicalWorldBalanceVelocityLimb";
import { preparePhysicalWorldBalanceDisturbance } from "./preparePhysicalWorldBalanceDisturbance";

/** Prepare a body's world-frame balance tracking. */
export function preparePhysicalWorldBalanceTracking(
  fixed: AutoMovieCorePhysicalWorldBalanceTracking.IFixed,
): (
  authoredAt: (
    t: number,
  ) => Readonly<Record<string, IAutoMovieSamplePhysicalTarget.IResult>>,
) => (
  moment: AutoMovieCorePhysicalWorldBalanceTracking.IMoment,
) => AutoMovieCorePhysicalBalance.IAdvanceResult | undefined {
  const { world, input, bound, body, at, dt } = fixed;
  const { balance } = body;
  if (!balance) return () => () => undefined;
  const limbs: IPhysicalWorldBalanceVelocityLimb[] = balance.pattern.limbs.map(
    (
      limb: IAutoMoviePhysicalRecoveryPolicy["pattern"]["limbs"][number],
    ): IPhysicalWorldBalanceVelocityLimb => ({
      bone: limb.bone,
      point: limb.localPoint ?? { x: 0, y: 0, z: 0 },
    }),
  );
  const centerOf: ReturnType<
    typeof AutoMovieCorePhysics.preparePhysicalAuthoredCenter
  > = preparePhysicalAuthoredCenter(body.profile);
  const advance: ReturnType<
    typeof AutoMovieCorePhysicalBalance.prepareAdvance
  > = preparePhysicalBalanceAdvance({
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
  const disturbance: ReturnType<typeof preparePhysicalWorldBalanceDisturbance> =
    preparePhysicalWorldBalanceDisturbance(input, body);
  return (
    authoredAt: (
      t: number,
    ) => Readonly<Record<string, IAutoMovieSamplePhysicalTarget.IResult>>,
  ): ((
    moment: AutoMovieCorePhysicalWorldBalanceTracking.IMoment,
  ) => AutoMovieCorePhysicalBalance.IAdvanceResult | undefined) =>
  (
    moment: AutoMovieCorePhysicalWorldBalanceTracking.IMoment,
  ): AutoMovieCorePhysicalBalance.IAdvanceResult | undefined => {
  const { t, target, authoredGoals } = moment;
  // The authored command the plan phases follow where IHMC follows its
  // planner's authored capture: its centre of mass and velocity;
  // their acceleration is the authored velocity differentiated over the
  // controller period, sampled again a substep earlier within the cache
  // interval: a derivative of the input, not a control rule.
  const now: AutoMovieCorePhysics.IAuthoredCenter = centerOf(authoredGoals);
  const before: AutoMovieCorePhysics.IAuthoredCenter = centerOf(
    authoredAt(t - dt),
  );
  if (!moment.rootDynamic || target.strength <= 0) return undefined;
  return advance({
    contacts: moment.contacts,
    command: {
      center: now.center,
      velocity: now.velocity,
      acceleration: scale(
        subtract(now.velocity, before.velocity),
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
          add(
            goal.velocity,
            cross(
              goal.angularVelocity,
              rotateVector(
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

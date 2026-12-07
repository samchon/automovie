import type { IAutoMoviePhysicalSegment, IAutoMovieSamplePhysicalTarget, IAutoMovieVector3 } from "@automovie/interface";
import type { AutoMovieEnginePhysicalBalanceTypes } from "../../physics/AutoMovieEnginePhysicalBalanceTypes";
import type { AutoMovieEnginePhysicalTracking } from "../../physics/AutoMovieEnginePhysicalTracking";
import type { AutoMovieEngineXpbdWorld } from "../../physics/AutoMovieEngineXpbdWorld";
import { add, cross, length, scale, subtract } from "../vectors/vector3";
import { preparePhysicalSupportPoint } from "../physical-shape-reads/preparePhysicalSupportPoint";
import { preparePhysicalTrackingForce } from "../physical-tracking/preparePhysicalTrackingForce";
import type { IPhysicalBalanceCentroidalPart } from "./IPhysicalBalanceCentroidalPart";

export function preparePhysicalBalanceCentroidalTask(
  fixed: Pick<
    AutoMovieEnginePhysicalBalanceTypes.ICentroidalTaskInput,
    "profile" | "segments" | "root" | "dt"
  >,
): (
  moment: Omit<
    AutoMovieEnginePhysicalBalanceTypes.ICentroidalTaskInput,
    "profile" | "segments" | "root" | "dt"
  >,
) => AutoMovieEngineXpbdWorld.IRootTask {
  /*
   * The whole-body momentum task of a root under internal actuation: the ground
   * reaction the supports should give, about the mass center.
   *
   * The ground reaction changes the whole body's momentum, so the task that asks
   * it is a momentum task (Herzog, Rotella, Mason, Grimminger, Schaal and
   * Righetti 2016; Orin, Goswami and Lee 2013, "Centroidal dynamics of a humanoid
   * robot"): its force tracks the mass center, `F = K (c_ref - c) - D (c' -
   * c'_ref) - m g`, and its moment about the mass center, where gravity has none,
   * is the trunk's orientation demand. The reference is the mass center the
   * target pose puts there once its root stands at the root's goal, so the root's
   * own shifts (recovery, lowering) move it with the root. A root error read on
   * the root body alone would leave the mass center free whenever the limbs carry
   * it while the root holds still.
   * @param fixed The body's profile and segments, its root and the native
   * step.
   * @returns The reader of the task: the mass center, the force and the moment.
   */
  const parts: IPhysicalBalanceCentroidalPart[] = fixed.profile.segments.map(
    (segment: IAutoMoviePhysicalSegment, index: number): IPhysicalBalanceCentroidalPart => ({
      segment,
      rigid: fixed.segments[index]!,
      aim: preparePhysicalSupportPoint(
        segment.centerOfMass,
      ),
    }),
  );
  const mass: number = fixed.profile.segments.reduce(
    (sum: number, segment: IAutoMoviePhysicalSegment): number =>
      sum + segment.mass,
    0,
  );
  const forceOf: ReturnType<
    typeof AutoMovieEnginePhysicalTracking.prepareForce
  > = preparePhysicalTrackingForce(fixed.dt);
  return (
    input: Omit<
      AutoMovieEnginePhysicalBalanceTypes.ICentroidalTaskInput,
      "profile" | "segments" | "root" | "dt"
    >,
  ): AutoMovieEngineXpbdWorld.IRootTask => {
    let center: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    let velocity: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    let planned: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    let plannedVelocity: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    for (const { segment, rigid, aim: aimOf } of parts) {
      const goal: IAutoMovieSamplePhysicalTarget.IResult =
      input.goals[segment.bone]!;
      const at: IAutoMovieVector3 = rigid.worldCom();
      const aim: IAutoMovieVector3 = aimOf(goal.pose);
      center = add(center, scale(at, segment.mass));
      velocity = add(
      velocity,
      scale(rigid.velocityAtPoint(at), segment.mass),
    );
      planned = add(planned, scale(aim, segment.mass));
      plannedVelocity = add(
      plannedVelocity,
      scale(
        add(
          goal.velocity,
          cross(
            goal.angularVelocity,
            subtract(aim, goal.pose.position),
          ),
        ),
        segment.mass,
      ),
    );
    }
    const root: IAutoMovieSamplePhysicalTarget.IResult = input.goals[fixed.root]!;
    const reference: IAutoMovieVector3 = add(
      scale(planned, 1 / mass),
      subtract(input.rootGoal, root.pose.position),
    );
    const referenceVelocity: IAutoMovieVector3 = add(
      scale(plannedVelocity, 1 / mass),
      subtract(input.rootVelocity, root.velocity),
    );
    const origin: IAutoMovieVector3 = scale(
      center,
      1 / mass,
    );
    let force: IAutoMovieVector3 = subtract(
      forceOf(
        subtract(reference, origin),
        subtract(
          scale(velocity, 1 / mass),
          referenceVelocity,
        ),
        mass,
        input.stiffness,
        input.damping,
        input.maximumForce,
      ),
      input.weight,
    );
    const magnitude: number = length(force);
    if (magnitude > input.maximumForce)
    force = scale(force, input.maximumForce / magnitude);
    return { origin, force, torque: input.torque };
  };
}

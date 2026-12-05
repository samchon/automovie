import type { IAutoMovieTransform, IAutoMovieVector3 } from "@automovie/interface";
import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeTrajectory } from "../../core/AutoMovieArchetypeTrajectory";
import { AutoMovieArchetypeEquineBank } from "../../animals/AutoMovieArchetypeEquineBank";
import type { AutoMovieArchetypeQuadruped } from "../../animals/AutoMovieArchetypeQuadruped";
import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";
import { AutoMovieArchetypeQuadrupedFooting } from "../../animals/AutoMovieArchetypeQuadrupedFooting";
import type { AutoMovieArchetypeQuadrupedGait } from "../../animals/AutoMovieArchetypeQuadrupedGait";
import type { QuadrupedCornerClear } from "../quadruped-placement/QuadrupedCornerClear";
import { ofQuadrupedCorner } from "../quadruped-placement/ofQuadrupedCorner";
import type { readQuadrupedJoints } from "../quadruped-anatomy/readQuadrupedJoints";
import { prepareCarryQuadrupedTail } from "../quadruped-anatomy/prepareCarryQuadrupedTail";
import type { EquineFootworkLimbGoal } from "./EquineFootworkLimbGoal";
import type { IEquineFootworkPlan } from "./IEquineFootworkPlan";
import { prepareEquineFootwork } from "./prepareEquineFootwork";
import { prepareLimbGoalEquineFootwork } from "./prepareLimbGoalEquineFootwork";

import type { IEquineRideTerrainTerrain } from "./IEquineRideTerrainTerrain";

/**
 * Prepare a ride's techniques and terrain.
 * Parameter animal: The source animal in its neutral pose.
 * Parameter species: The animal's species.
 * Parameter trajectory: The ride's trajectory.
 * Parameter plan: The trajectory plan.
 * Parameter gait: The ride's fixed gait, if any.
 * Parameter rig: The animal's admitted joints.
 * Returns: The terrain.
 * As `EquineFootwork.prepare` and
 * `AutoMovieArchetypeQuadrupedFooting.prepare` refuse.
 */
export function prepareEquineRideTerrain<Id extends string, D extends string>(
  animal: AutoMovieArchetype<Id, D>,
  species: AutoMovieArchetypeQuadruped.ISpecies,
  trajectory: AutoMovieArchetypeQuadruped.IRideTrajectory,
  plan: AutoMovieArchetypeTrajectory.IPlan,
  gait: AutoMovieArchetypeQuadrupedGait.Gait | undefined,
  rig: ReturnType<typeof readQuadrupedJoints>,
  fixedFooting: boolean,
): IEquineRideTerrainTerrain<Id, D> {
  const footwork: IEquineFootworkPlan = prepareEquineFootwork(
    species.archetype,
    trajectory,
    plan,
    gait,
    {
      leftFore: rig.limbs.leftFore[4]!,
      rightFore: rig.limbs.rightFore[4]!,
      leftHind: rig.limbs.leftHind[4]!,
      rightHind: rig.limbs.rightHind[4]!,
    },
    {
      leftFore: { ...rig.limbs.leftFore[4]!, z: rig.limbs.leftFore[0]!.z },
      rightFore: { ...rig.limbs.rightFore[4]!, z: rig.limbs.rightFore[0]!.z },
      leftHind: { ...rig.limbs.leftHind[4]!, z: rig.limbs.leftHind[0]!.z },
      rightHind: { ...rig.limbs.rightHind[4]!, z: rig.limbs.rightHind[0]!.z },
    },
    rig.limbs.leftFore[0]!.y - rig.limbs.leftFore[4]!.y,
    AutoMovieArchetypeEquineBank.tail(animal.parts),
  );
  const ground: AutoMovieArchetypeQuadrupedFooting.IPlan | undefined =
    AutoMovieArchetypeQuadrupedFooting.prepare(
      species.archetype,
      trajectory.footing,
      footwork.slide !== undefined,
      animal,
    );
  const corner: QuadrupedCornerClear = ofQuadrupedCorner(
    trajectory.footing,
  );
  function mover(
    limb: AutoMovieArchetypeQuadrupedBody.Limb,
  ): (point: IAutoMovieVector3) => IAutoMovieVector3 {
    const chain: readonly IAutoMovieVector3[] = rig.limbs[limb];
    const pastern: number = Math.hypot(
      chain[4]!.x - chain[3]!.x,
      chain[4]!.y - chain[3]!.y,
      chain[4]!.z - chain[3]!.z,
    );
    return (point: IAutoMovieVector3): IAutoMovieVector3 =>
      corner(point, pastern);
  }
  function prepareGoal(
    limb: AutoMovieArchetypeQuadrupedBody.Limb,
  ): EquineFootworkLimbGoal {
    return prepareLimbGoalEquineFootwork(
      footwork,
      limb.endsWith("Fore"),
      rig.limbs[limb][4]!,
      rig.limbs[limb][0]!,
      ground,
      fixedFooting,
    );
  }
  const banked: boolean =
    ground !== undefined &&
    footwork.bank.length + footwork.scramble.length > 0;
  const carry:
    | ((
        model: AutoMovieArchetype<Id, D>,
        placement: IAutoMovieTransform,
      ) => AutoMovieArchetype<Id, D>)
    | undefined =
    banked ? prepareCarryQuadrupedTail(animal, species, ground!) : undefined;
  return {
    footwork,
    ground,
    clear: {
      leftFore: mover("leftFore"),
      rightFore: mover("rightFore"),
      leftHind: mover("leftHind"),
      rightHind: mover("rightHind"),
    },
    goal: {
      leftFore: prepareGoal("leftFore"),
      rightFore: prepareGoal("rightFore"),
      leftHind: prepareGoal("leftHind"),
      rightHind: prepareGoal("rightHind"),
    },
    tail: (
      model: AutoMovieArchetype<Id, D>,
      placement: IAutoMovieTransform,
    ): AutoMovieArchetype<Id, D> =>
      banked
        ? carry!(model, placement)
        : model,
  };
}

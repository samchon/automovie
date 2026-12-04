import type {
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeTrajectory } from "../../core/AutoMovieArchetypeTrajectory";
import { AutoMovieArchetypeEquineBank } from "../../animals/AutoMovieArchetypeEquineBank";
import type { AutoMovieArchetypeQuadruped } from "../../animals/AutoMovieArchetypeQuadruped";
import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";
import { AutoMovieArchetypeQuadrupedFooting } from "../../animals/AutoMovieArchetypeQuadrupedFooting";
import type { AutoMovieArchetypeQuadrupedGait } from "../../animals/AutoMovieArchetypeQuadrupedGait";
import { QuadrupedCorner } from "../quadruped-placement/QuadrupedCorner";
import type { QuadrupedJoints } from "../quadruped-anatomy/QuadrupedJoints";
import { QuadrupedTail } from "../quadruped-anatomy/QuadrupedTail";
import { EquineFootwork } from "./EquineFootwork";

/*
 * A quadruped ride's techniques and terrain, prepared once for its route: the
 * admitted equine footwork, the authored footing, each hoof's foothold kept
 * clear of the footing's concave edges by its own pastern (`QuadrupedCorner`),
 * each hoof's goal under the techniques (`EquineFootwork.prepareLimbGoal`), and the
 * tail carried over the footing a bank technique meets (`QuadrupedTail`).
 */
export namespace EquineRideTerrain {
  /*
   * The prepared techniques and terrain of one ride.
   */
  export interface ITerrain<Id extends string, D extends string> {
    /*
     * The admitted equine footwork.
     */
    footwork: EquineFootwork.IPlan;
    /*
     * The authored footing, absent on level ground.
     */
    ground: AutoMovieArchetypeQuadrupedFooting.IPlan | undefined;
    /*
     * Each hoof's foothold mover, clear of the footing's concave edges by its
     * pastern.
     */
    clear: Readonly<
      Record<
        AutoMovieArchetypeQuadrupedBody.Limb,
        (point: IAutoMovieVector3) => IAutoMovieVector3
      >
    >;
    /*
     * Each hoof's goal at a film second under the techniques, from its gait's
     * goal in the body's placement.
     */
    goal: Readonly<
      Record<AutoMovieArchetypeQuadrupedBody.Limb, EquineFootwork.LimbGoal>
    >;
    /*
     * A posed model with its tail carried over the footing, when a bank
     * technique meets a face.
     */
    tail: (
      model: AutoMovieArchetype<Id, D>,
      placement: IAutoMovieTransform,
    ) => AutoMovieArchetype<Id, D>;
  }

  /*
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
  export function prepare<Id extends string, D extends string>(
    animal: AutoMovieArchetype<Id, D>,
    species: AutoMovieArchetypeQuadruped.ISpecies,
    trajectory: AutoMovieArchetypeQuadruped.IRideTrajectory,
    plan: AutoMovieArchetypeTrajectory.IPlan,
    gait: AutoMovieArchetypeQuadrupedGait.Gait | undefined,
    rig: ReturnType<typeof QuadrupedJoints.read>,
    fixedFooting: boolean,
  ): ITerrain<Id, D> {
    const footwork: EquineFootwork.IPlan = EquineFootwork.prepare(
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
    const corner: QuadrupedCorner.Clear = QuadrupedCorner.of(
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
    ): EquineFootwork.LimbGoal {
      return EquineFootwork.prepareLimbGoal(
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
      banked ? QuadrupedTail.prepareCarry(animal, species, ground!) : undefined;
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
}

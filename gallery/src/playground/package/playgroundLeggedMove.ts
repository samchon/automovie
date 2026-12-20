import * as archetypes from "@automovie/archetypes";
import { AutoMovieCoreEntity } from "@automovie/core";
import type {
  AutoMovieQuadrupedLink,
  IAutoMovieAffordance,
  IAutoMovieError,
  IAutoMovieResult,
  IAutoMovieEntity,
  IAutoMovieSuppliedModel,
  IAutoMovieMotionMovement,
  IAutoMovieMotionTrajectory,
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionPose,
  IAutoMovieRigidTransform,
  IAutoMovieTransform,
} from "@automovie/interface";
import {
  AutoMovieMotionLegged,
  AutoMovieMotionQuadrupedGait,
} from "@automovie/motions";

import type { ArchetypeRegistry } from "../../archetypes/ArchetypeRegistry";
import { PlaygroundConstraintRefusal } from "./PlaygroundConstraintRefusal";
import { playMovement } from "./playMovement";

/**
 * Move a quadruped archetype along a trajectory by the legged law
 * (`AutoMovieMotionLegged.move`) over the supplied animal.
 * (`AutoMovieCoreEntity.fromModel`), as the playground's ride reader.
 *
 * The compiler plans the trajectory and the
 * table of the animal's kind times its footfalls at its withers height, hip
 * height and mass, so a trajectory its gaits cannot cover is refused before
 * the take plays. Each film second reads the plan's root as the animal's
 * placement and draws the animal at the plan's pose
 * (`AutoMovieCoreEntity.prepareDraw`), its neck nodding, as an archetype re-posed
 * with its contacts moved by the links their sites ride, so a rider reads the
 * saddle where the animal carries it. The ride's instants are the plan's: the
 * trajectory's and the footfalls'.
 *
 * @param animal The quadruped archetype at rest.
 * @param trajectory The trajectory its root follows.
 * @param subject The placed animal's identity in the composition.
 * @returns The prepared ride or the trajectory or gait findings.
 */
export function playgroundLeggedMove(
  animal: archetypes.AutoMovieArchetype<string, string>,
  trajectory: IAutoMovieMotionTrajectory.ITrajectory,
  subject: string,
): IAutoMovieResult<ArchetypeRegistry.IRide, IAutoMovieError, null> {
  const result = playgroundLeggedMove.prepare(animal, trajectory, subject);
  if (!result.success) return result;
  const { plan, movement, models, prepared, restLinks } = result.value;
  const draw = AutoMovieCoreEntity.prepareDrawFromLinks(
    animal,
    prepared.entity,
    restLinks,
  );
  const value: ArchetypeRegistry.IRide = {
    movement,
    models,
    linkParts: prepared.entity.bodies.flatMap(({ parts }) => parts),
    at: (seconds: number): ArchetypeRegistry.ISample => {
      const pose: IAutoMovieMotionPose<AutoMovieQuadrupedLink> =
        plan.pose(seconds);
      // Each contact moves with the link its site rides; one the entity does
      // not carry keeps its rest frame.
      const posed: IAutoMovieEntity.IPosed<AutoMovieQuadrupedLink, string> =
        prepared.pose({ root: ORIGIN, links: pose.links, travels: pose.travels });
      const frames: IAutoMovieTransform[] = animal.affordances.map(
        (affordance: IAutoMovieAffordance): IAutoMovieTransform => {
          const site: IAutoMovieRigidTransform | undefined = posed.sites[affordance.id];
          return site === undefined
            ? affordance.frame
            : {
                translation: site.position,
                rotation: site.rotation,
                scale: affordance.frame.scale,
              };
        },
      );
      let model: archetypes.AutoMovieArchetype<string, string> | undefined;
      return {
        placement: {
          translation: pose.root.position,
          rotation: pose.root.rotation,
          scale: { x: 1, y: 1, z: 1 },
        },
        state: {},
        get archetype() {
          return (model ??= animal.reposed(draw(posed.links).parts, frames));
        },
      };
    },
    instants: plan.instants.map(
      (
        instant: IAutoMovieMotionEntityPlan.IInstant,
      ): ArchetypeRegistry.IInstant => ({
        label: instant.name,
        seconds: instant.time,
      }),
    ),
  };
  return { ...result, value };
}

export namespace playgroundLeggedMove {
  /** A prepared legged route and the skeleton needed to draw it. */
  export interface IPrepared {
    plan: IAutoMovieMotionEntityPlan<AutoMovieQuadrupedLink>;
    movement: IAutoMovieMotionMovement;
    models: readonly IAutoMovieSuppliedModel[];
    prepared: IAutoMovieEntity.IPrepared<AutoMovieQuadrupedLink, string>;
    restLinks: Readonly<Record<AutoMovieQuadrupedLink, IAutoMovieRigidTransform>>;
  }

  /** A solo walk and a draft team declare the same gait. */
  export function inputs(
    animal: archetypes.AutoMovieArchetype<string, string>,
    trajectory: IAutoMovieMotionTrajectory.ITrajectory,
    subject: string,
  ): AutoMovieMotionLegged.IMove<string, string, AutoMovieQuadrupedLink> {
    return {
      table: AutoMovieMotionQuadrupedGait.TABLES[animal.archetype as AutoMovieMotionQuadrupedGait.Kind],
      model: playMovement.reference(subject),
      trajectory,
      neck: "neck",
    };
  }

  /** Keep the leader declaration available for a subsequent tow. */
  export function prepare(
    animal: archetypes.AutoMovieArchetype<string, string>,
    trajectory: IAutoMovieMotionTrajectory.ITrajectory,
    subject: string,
  ): IAutoMovieResult<IPrepared, IAutoMovieError, null> {
    const movement: IAutoMovieMotionMovement = AutoMovieMotionLegged.move(inputs(animal, trajectory, subject));
    const models: IAutoMovieSuppliedModel[] = [playMovement.supplied(subject, animal)];
    const moved: ReturnType<typeof playMovement.rig> =
      PlaygroundConstraintRefusal.located(playMovement.rig(movement, { roots: models }), subject);
    if (!moved.success) return { ...moved, value: null };
    const plan = moved.value as IAutoMovieMotionEntityPlan<AutoMovieQuadrupedLink>;
    const prepared = AutoMovieCoreEntity.prepare(plan.entity);
    const restLinks = prepared.pose({ root: ORIGIN, links: {}, travels: {} }).links;
    return { ...moved, value: { plan, movement, models, prepared, restLinks } };
  }
}

/* The model's origin as a pose's root. */
const ORIGIN: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};

import * as archetypes from "@automovie/archetypes";
import {
  AutoMovieCoreEntity,
  AutoMovieCoreMotionTrajectoryPlanner,
} from "@automovie/core";
import type {
  AutoMovieQuadrupedLink,
  IAutoMovieAffordance,
  IAutoMovieError,
  IAutoMovieResult,
  IAutoMovieEntity,
  IAutoMovieMotionLegged,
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
 * (`AutoMovieMotionLegged.move`) over the animal's entity
 * (`AutoMovieArchetypeQuadrupedEntity.of`), as the playground's ride reader.
 *
 * The trajectory is planned by the engine (`AutoMovieCoreMotionTrajectoryPlanner`), and the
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
  const { plan, movement, prepared, restLinks } = result.value;
  const project = animal.prepareLinkedPose(prepared.entity, restLinks);
  const draw = project === undefined
    ? AutoMovieCoreEntity.prepareDrawFromLinks(animal, prepared.entity, restLinks)
    : undefined;
  const value: ArchetypeRegistry.IRide = {
    movement,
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
      const admitted = project?.(posed.links, frames);
      const full = draw === undefined ? undefined : animal.reposed(draw(posed.links).parts, frames);
      return {
        placement: {
          translation: pose.root.position,
          rotation: pose.root.rotation,
          scale: { x: 1, y: 1, z: 1 },
        },
        state: {},
        ...(admitted === undefined ? {} : { frame: admitted.frame }),
        get archetype() { return admitted?.model() ?? full!; },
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
  export interface IPrepared extends ISkeleton {
    plan: IAutoMovieMotionEntityPlan<AutoMovieQuadrupedLink>;
    movement: IAutoMovieMotionMovement;
  }

  interface ISkeleton {
    prepared: IAutoMovieEntity.IPrepared<AutoMovieQuadrupedLink, string>;
    restLinks: Readonly<Record<AutoMovieQuadrupedLink, IAutoMovieRigidTransform>>;
  }

  /** A solo walk and a draft team read the same gait inputs. */
  export interface IInputs extends ISkeleton {
    move: IAutoMovieMotionLegged.IMove<string, string, AutoMovieQuadrupedLink, string>;
  }

  /** Prepare the stock gait for its own poses and any entity following its sites. */
  export function prepare(
    animal: archetypes.AutoMovieArchetype<string, string>,
    trajectory: IAutoMovieMotionTrajectory.ITrajectory,
    subject: string,
  ): IAutoMovieResult<IPrepared, IAutoMovieError, null> {
    const input: IAutoMovieResult<IInputs, IAutoMovieError, null> = inputs(animal, trajectory, subject);
    if (!input.success) return input;
    const { move, prepared, restLinks } = input.value;
    const movement: IAutoMovieMotionMovement = AutoMovieMotionLegged.move(move);
    const moved: ReturnType<typeof playMovement.rig> =
      PlaygroundConstraintRefusal.located(playMovement.rig(movement), subject);
    const warnings: IAutoMovieError[] = [...(input.warnings ?? []), ...(moved.warnings ?? [])];
    if (!moved.success) return { ...moved, value: null, warnings };
    const plan = moved.value as IAutoMovieMotionEntityPlan<AutoMovieQuadrupedLink>;
    return { ...moved, value: { plan, movement, prepared, restLinks }, warnings };
  }

  /** Prepare the path and rest geometry without scheduling the gait twice. */
  export function inputs(
    animal: archetypes.AutoMovieArchetype<string, string>,
    trajectory: IAutoMovieMotionTrajectory.ITrajectory,
    subject: string,
  ): IAutoMovieResult<IInputs, IAutoMovieError, null> {
    const planned = PlaygroundConstraintRefusal.located(
      AutoMovieCoreMotionTrajectoryPlanner.plan(trajectory),
      subject,
    );
    if (!planned.success) return { ...planned, value: null };
    const entity: IAutoMovieEntity<AutoMovieQuadrupedLink> = {
      ...archetypes.AutoMovieArchetypeQuadrupedEntity.of(animal),
      id: subject,
    };
    const prepared: IAutoMovieEntity.IPrepared<AutoMovieQuadrupedLink, string> =
      AutoMovieCoreEntity.prepare(entity);
    const restLinks: ISkeleton["restLinks"] = prepared.pose({ root: ORIGIN, links: {}, travels: {} }).links;
    const hip: number = restLinks.leftHindFemur.position.y;
    const dimensions: Readonly<Partial<Record<string, number>>> = animal.dimensions;
    const move: IInputs["move"] = {
      table: AutoMovieMotionQuadrupedGait.TABLES[animal.archetype as AutoMovieMotionQuadrupedGait.Kind],
      body: {
        withers: dimensions.withersHeight!,
        hip,
        mass: animal.properties.mass,
      },
      trajectory: planned.value,
      entity,
      neck: "neck",
    };
    return { ...planned, value: { move, prepared, restLinks } };
  }
}

/* The model's origin as a pose's root. */
const ORIGIN: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};

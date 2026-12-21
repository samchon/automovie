import { AutoMovieGeometryKinematicsOperations as Kinematics } from "@automovie/geometry";
import type {
  AutoMovieQuadrupedLink,
  IAutoMovieAffordance,
  IAutoMovieError,
  IAutoMovieResult,
  IAutoMovieEntity,
  IAutoMovieModelDeclaration,
  IAutoMovieMotionMovement,
  IAutoMovieMotionTrajectory,
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionPose,
  IAutoMovieRigidTransform,
  IAutoMovieTransform,
} from "@automovie/interface";
import {
  AutoMovieMotionEquineGait,
  AutoMovieMotionLegged,
  AutoMovieMotionQuadrupedGait,
} from "@automovie/motions";

import { prepareGalleryModel } from "../../archetypes/prepareGalleryModel";
import type { ArchetypeRegistry } from "../../archetypes/ArchetypeRegistry";
import { PlaygroundConstraintRefusal } from "./PlaygroundConstraintRefusal";
import { playMovement } from "./playMovement";

/**
 * Move a quadruped archetype along a trajectory by the legged law
 * (`AutoMovieMotionLegged.move`) over the supplied animal.
 *
 * The compiler plans the trajectory and the
 * table of the animal's kind times its footfalls at its withers height, hip
 * height and mass, so a trajectory its gaits cannot cover is refused before
 * the take plays. Each film second reads the plan's root as the animal's
 * placement and draws the animal at the plan's pose
 * (`Kinematics.prepareEntityDraw`), its neck nodding, as an archetype re-posed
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
  animal: ArchetypeRegistry.Model,
  trajectory: IAutoMovieMotionTrajectory.ITrajectory,
  subject: string,
): IAutoMovieResult<ArchetypeRegistry.IRide, IAutoMovieError, null> {
  const result = playgroundLeggedMove.prepare(animal, trajectory, subject);
  if (!result.success) return result;
  const { plan, movement, models, prepared, restLinks } = result.value;
  const draw = Kinematics.prepareEntityDrawFromLinks(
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
      let model: ArchetypeRegistry.Model | undefined;
      return {
        placement: {
          translation: pose.root.position,
          rotation: pose.root.rotation,
          scale: { x: 1, y: 1, z: 1 },
        },
        state: {},
        get archetype() {
          return (model ??= prepareGalleryModel.frame(
            animal, draw(posed.links).parts,
            animal.affordances.map((site, i) => ({ ...site, frame: frames[i]! })),
          ));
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
    models: readonly IAutoMovieModelDeclaration[];
    prepared: IAutoMovieEntity.IPrepared<AutoMovieQuadrupedLink, string>;
    restLinks: Readonly<Record<AutoMovieQuadrupedLink, IAutoMovieRigidTransform>>;
  }

  export type QuadrupedSpecies = keyof typeof AutoMovieMotionQuadrupedGait.WALK | "horse";

  const REFERENCE_HEIGHT: Readonly<Record<QuadrupedSpecies, number>> = {
    horse: 1.6,
    dog: 0.55,
    cat: 0.25,
    camel: 1.85,
    ox: 1.2,
  };

  const CONTRALATERAL_LAG: Readonly<Record<QuadrupedSpecies, number>> = {
    horse: 0.25,
    dog: 0.15,
    cat: 0.206,
    camel: 0.14293928555816957,
    ox: 0.22450064886615764,
  };

  /** Build the staged gait table for a quadruped archetype species. */
  export function gaitTable(archetype: string): AutoMovieMotionQuadrupedGait.ITable {
    const kind: QuadrupedSpecies =
      archetype in REFERENCE_HEIGHT ? (archetype as QuadrupedSpecies) : "horse";
    const pose: AutoMovieMotionEquineGait.IGaitPose = {
      bob: 0,
      nod: { range: 0, timing: "support" },
      lift: { fore: 0.04, hind: 0.04 },
      fold: { fore: 45, hind: 30 },
    };
    const follow = { fore: 0.3, hind: 0.3 } as const;
    if (kind === "horse")
      return AutoMovieMotionEquineGait.gaits({
        reference: REFERENCE_HEIGHT.horse,
        scaling: "absolute",
        hysteresis: 0,
        follow,
        pose: { walk: pose, trot: pose, canter: pose, gallop: pose },
        changes: {
          trot: { type: "speed", speed: 2.5 },
          canter: { type: "speed", speed: 5 },
          gallop: { type: "speed", speed: 6.5 },
        },
      });
    const lag = CONTRALATERAL_LAG[kind];
    return AutoMovieMotionQuadrupedGait.walk({
      reference: REFERENCE_HEIGHT[kind],
      rows: AutoMovieMotionQuadrupedGait.WALK[kind],
      phases: {
        leftFore: 0,
        rightFore: 0.5,
        leftHind: 1 - lag,
        rightHind: 0.5 - lag,
      },
      ...pose,
      follow,
    });
  }

  /** A solo walk and a draft team declare the same gait. */
  export function inputs(
    animal: ArchetypeRegistry.Model,
    trajectory: IAutoMovieMotionTrajectory.ITrajectory,
    subject: string,
  ): AutoMovieMotionLegged.IMove<string, string, AutoMovieQuadrupedLink> {
    return {
      table: gaitTable(animal.archetype),
      model: playMovement.reference(subject),
      trajectory,
      ground: { type: "plane", height: 0 },
      neck: "neck",
    };
  }

  /** Keep the leader declaration available for a subsequent tow. */
  export function prepare(
    animal: ArchetypeRegistry.Model,
    trajectory: IAutoMovieMotionTrajectory.ITrajectory,
    subject: string,
  ): IAutoMovieResult<IPrepared, IAutoMovieError, null> {
    const movement: IAutoMovieMotionMovement = AutoMovieMotionLegged.move(inputs(animal, trajectory, subject));
    const models: IAutoMovieModelDeclaration[] = [animal.declaration];
    const moved: ReturnType<typeof playMovement.rig> =
      PlaygroundConstraintRefusal.located(playMovement.rig(movement, { roots: models }), subject);
    if (!moved.success) return { ...moved, value: null };
    const plan = moved.value as IAutoMovieMotionEntityPlan<AutoMovieQuadrupedLink>;
    const prepared = Kinematics.prepareEntity(plan.entity);
    const restLinks = prepared.pose({ root: ORIGIN, links: {}, travels: {} }).links;
    return { ...moved, value: { plan, movement, models, prepared, restLinks } };
  }
}

/* The model's origin as a pose's root. */
const ORIGIN: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};

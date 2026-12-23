import { AutoMovieCompiler } from "@automovie/compiler";
import type { IPlaygroundComposition } from "../structures/IPlaygroundComposition";
import type {
  AutoMovieQuadrupedLink,
  IAutoMovieCompilerEntityDraw,
  IAutoMovieError,
  IAutoMovieResult,
  IAutoMovieModelDeclaration,
  IAutoMovieMotionMovement,
  IAutoMovieMotionTrajectory,
  IAutoMovieMotionEntityPlan,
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
 * placement and draws the animal at the plan's pose through
 * `compiler.motion.query.prepareEntityDraw`, its neck nodding, as an archetype
 * re-posed with its contacts moved by the links their sites ride, so a rider
 * reads the saddle where the animal carries it. The ride's instants are the
 * plan's: the trajectory's and the footfalls'.
 *
 * @param animal The quadruped archetype at rest.
 * @param trajectory The trajectory its root follows.
 * @param subject The placed animal's identity in the composition.
 * @param gait The staged animal clock.
 * @returns The prepared ride or the trajectory or gait findings.
 */
export function playgroundLeggedMove(
  animal: ArchetypeRegistry.Model,
  trajectory: IAutoMovieMotionTrajectory.ITrajectory,
  subject: string,
  gait: IPlaygroundComposition.Gait,
  compiler?: AutoMovieCompiler,
): IAutoMovieResult<ArchetypeRegistry.IRide, IAutoMovieError, null> {
  const result = playgroundLeggedMove.prepare(animal, trajectory, subject, gait, compiler);
  if (!result.success) return result;
  const { draw, movement, models } = result.value;
  const value: ArchetypeRegistry.IRide = {
    movement,
    models,
    linkParts: draw.linkParts,
    at: (seconds: number): ArchetypeRegistry.ISample => {
      const sampled = draw.read(seconds);
      if (!sampled.success)
        throw new Error(sampled.errors.map((error) => error.reason).join("\n"));
      const { root, parts, affordances } = sampled.value;
      let model: ArchetypeRegistry.Model | undefined;
      return {
        placement: {
          translation: root.position,
          rotation: root.rotation,
          scale: { x: 1, y: 1, z: 1 },
        },
        state: {},
        get archetype() {
          return (model ??= prepareGalleryModel.frame(animal, [...parts], [...affordances]));
        },
      };
    },
    instants: draw.instants.map(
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
  /** A prepared legged route and the compiler entity draw reader for it. */
  export interface IPrepared {
    plan: IAutoMovieMotionEntityPlan<AutoMovieQuadrupedLink>;
    movement: IAutoMovieMotionMovement;
    models: readonly IAutoMovieModelDeclaration[];
    draw: IAutoMovieCompilerEntityDraw.IReader;
  }

  /** Build a gait from the staged clock and footfall phases. */
  export function gaitTable(gait: IPlaygroundComposition.Gait): AutoMovieMotionQuadrupedGait.ITable {
    const pose: AutoMovieMotionEquineGait.IGaitPose = {
      bob: 0,
      nod: { range: 0, timing: "support" },
      lift: { fore: 0.04, hind: 0.04 },
      fold: { fore: 45, hind: 30 },
    };
    const follow = { fore: 0.3, hind: 0.3 } as const;
    if (gait.type === "equine")
      return AutoMovieMotionEquineGait.gaits({
        reference: gait.reference,
        scaling: "absolute",
        hysteresis: 0,
        follow,
        pose: { walk: pose, trot: pose, canter: pose, gallop: pose },
        gallopHind: 0.42,
        changes: {
          trot: { type: "speed", speed: 2.5 },
          canter: { type: "speed", speed: 5 },
          gallop: { type: "speed", speed: 6.5 },
        },
      });
    const lag = gait.lag;
    return AutoMovieMotionQuadrupedGait.walk({
      reference: gait.reference,
      scaling: "absolute",
      rows: AutoMovieMotionQuadrupedGait.WALK[gait.rows],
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
    gait: IPlaygroundComposition.Gait,
    trajectory: IAutoMovieMotionTrajectory.ITrajectory,
    subject: string,
  ): AutoMovieMotionLegged.IMove<string, string, AutoMovieQuadrupedLink> {
    return {
      table: gaitTable(gait),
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
    gait: IPlaygroundComposition.Gait,
    compiler?: AutoMovieCompiler,
  ): IAutoMovieResult<IPrepared, IAutoMovieError, null> {
    const owned = compiler === undefined;
    const session = compiler ?? new AutoMovieCompiler();
    try {
      const movement: IAutoMovieMotionMovement = AutoMovieMotionLegged.move(inputs(gait, trajectory, subject));
      const models: IAutoMovieModelDeclaration[] = [animal.declaration];
      const moved: ReturnType<typeof playMovement.rig> =
        PlaygroundConstraintRefusal.located(playMovement.rig(movement, { roots: models, compiler: session }), subject);
      if (!moved.success) return { ...moved, value: null };
      const plan = moved.value as IAutoMovieMotionEntityPlan<AutoMovieQuadrupedLink>;
      const drawn = PlaygroundConstraintRefusal.located(
        session.motion.query.prepareEntityDraw(animal, plan),
        subject,
      );
      if (!drawn.success) return { ...drawn, value: null };
      return { ...moved, value: { plan, movement, models, draw: drawn.value } };
    } finally {
      if (owned) session.close();
    }
  }
}

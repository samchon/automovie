import type {
  IAutoMovieShotDisplay,
  IAutoMovieProductionSoundEvent,
  IAutoMovieProductionSoundPlan,
  IAutoMovieSceneNode,
  IAutoMovieVector3,
} from "@automovie/interface";

/** Build and read the shot records exercised by contact foley cases. */
export namespace contactFoleyFixture {
  /** The cup's recorded contact with the table at `time`. */
  export function landing(
    id: string,
    time: number,
    velocity: IAutoMovieVector3,
  ): IAutoMovieShotDisplay["interactions"][number] {
    return {
      shotSecond: time,
      interaction: {
        id,
        kind: "contact",
        source: "collisionSolver",
        filmSecond: time,
        occurrence: null,
        actor: null,
        target: "table",
        object: "cup",
        point: null,
        actionIndex: null,
        reaction: null,
        velocity,
        exit: null,
        normal: null,
        impulse: null,
        force: null,
      },
    };
  }

  /** Build a static scene node with identity rotation and uniform scale. */
  export function node(
    id: string,
    translation: IAutoMovieSceneNode["transform"]["translation"],
    scale: number,
  ): IAutoMovieSceneNode {
    return {
      id,
      model: `${id}-model`,
      transform: {
        translation,
        rotation: { x: 0, y: 0, z: 0, w: 1 },
        scale: { x: scale, y: scale, z: scale },
      },
      motion: null,
      pose: null,
    };
  }

  /** Read the first sound entry for a source event present in the plan. */
  export function eventOf(
    plan: IAutoMovieProductionSoundPlan,
    event: string,
  ): IAutoMovieProductionSoundEvent {
    return plan.events.find(
      (candidate: IAutoMovieProductionSoundEvent): boolean =>
        candidate.event === event,
    )!;
  }
}

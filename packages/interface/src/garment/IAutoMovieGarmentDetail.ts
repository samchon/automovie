import type { IAutoMovieDeliveryCrop } from "../cinematics/IAutoMovieDeliveryCrop";
import type { IAutoMovieResolvedCamera } from "../cinematics/IAutoMovieResolvedCamera";
import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";

/** How finely each actor's cloth is moved, chosen from how large the camera shows it. */
export interface IAutoMovieGarmentDetail {
  /**
   * Levels of each actor's cloth by the actor's id, from the finest to the
   * coarsest. The first one is the full cloth. An actor without an entry has only
   * that.
   */
  readonly levels: Readonly<Record<string, readonly IAutoMovieGarmentDetail.ILevel[]>>;

  /** Largest pixels that a cloth may be drawn beside its full solve. */
  readonly pixels: number;

  /** Seconds for which the present approach and turn of the camera are carried on. */
  readonly lookahead: number;

  /** Actors that may take a finer level in one call. A cut has no such limit. */
  readonly promotions: number;

  /**
   * How long a coarser level must have sufficed before an actor takes it, one level
   * at a time, and the share of `pixels` that it must keep to meanwhile.
   */
  readonly demotion: { readonly seconds: number; readonly share: number };
}
export namespace IAutoMovieGarmentDetail {
  /** One mesh that an actor's cloth can be moved with. */
  export interface ILevel {
    readonly id: string;

    /** Largest certified metres between this level and the full cloth. */
    readonly drift: number;
  }

  /** The camera a frame is drawn through. */
  export interface ICamera {
    /** World placement, looking down local -Z. */
    readonly camera: IAutoMovieResolvedCamera;

    /** Vertical field of view of the whole gate, degrees. */
    readonly fovY: number;

    /** Width over height of the whole gate. */
    readonly aspect: number;

    /** Near plane, metres. */
    readonly near: number;

    /** Far plane, metres. */
    readonly far: number;

    /** The delivered window of the gate. Absent: the whole gate. */
    readonly crop?: IAutoMovieDeliveryCrop;

    /** Height of the drawn picture in pixels, of the window when there is one. */
    readonly height: number;
  }

  /** One actor's shown cloth. */
  export interface IActor {
    readonly actor: string;

    /** World sphere around the cloth, metres. */
    readonly sphere: { readonly center: IAutoMovieVector3; readonly radius: number };

    /**
     * An upright cylinder about the sphere's centre that holds the cloth too. It
     * tells a tall, narrow actor beside the picture apart from one inside it.
     */
    readonly cylinder?: { readonly radius: number; readonly halfHeight: number };

    /** Whether the actor's cloth stays full whatever the camera does. */
    readonly priority?: boolean;
  }

  /** One frame of planner input. */
  export interface IProps {
    readonly camera: ICamera;

    /** Actors with shown cloth. Their order does not change the plan. */
    readonly actors: readonly IActor[];

    /** The state of the preceding call, or null at the first frame and after a cut. */
    readonly previous: IState | null;

    /** Seconds since the preceding call. */
    readonly elapsed: number;
  }

  /** What one call hands to the next. */
  export interface IState {
    readonly actors: Readonly<Record<string, IActorState>>;
  }

  export interface IActorState {
    /** Index of the level in use. */
    readonly level: number;

    /** Seconds for which a coarser level would have sufficed. */
    readonly eased: number;

    /** The sphere's centre in the camera's frame. */
    readonly center: IAutoMovieVector3;
  }

  /** The level chosen for one actor. */
  export interface IChoice {
    readonly actor: string;

    /** Whether the cloth can be in the picture now or within the lookahead. */
    readonly visible: boolean;

    /** Diameter of the actor's sphere on the drawn picture, pixels. */
    readonly projectedPixels: number;

    /** Id of the level to show. */
    readonly level: string;

    /** Largest pixels between this level and the full cloth on the picture. */
    readonly errorPixels: number;
  }

  export interface IPlan {
    /** One choice per given actor, in the given order. */
    readonly actors: readonly IChoice[];
    readonly state: IState;
  }
}

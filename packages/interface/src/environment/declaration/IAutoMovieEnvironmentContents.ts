import type { IAutoMovieEnvironmentBuilding } from "./IAutoMovieEnvironmentBuilding";
import type { IAutoMovieEnvironmentCarrier } from "./IAutoMovieEnvironmentCarrier";
import type { IAutoMovieEnvironmentEmitter } from "./IAutoMovieEnvironmentEmitter";
import type { IAutoMovieEnvironmentEnclosed } from "./IAutoMovieEnvironmentEnclosed";
import type { IAutoMovieEnvironmentFurnishing } from "./IAutoMovieEnvironmentFurnishing";
import type { IAutoMovieEnvironmentMass } from "./IAutoMovieEnvironmentMass";
import type { IAutoMovieEnvironmentObject } from "./IAutoMovieEnvironmentObject";
import type { IAutoMovieEnvironmentTerrain } from "./IAutoMovieEnvironmentTerrain";

/**
 * What each environment content kind carries, keyed by its `type` (#8827).
 *
 * This is an open registry: a package that registers a custom environment
 * content kind via `AutoMovieCompiler.IProps.environmentKinds` adds its
 * content shape here by module augmentation so authored declarations are
 * statically typed without casts.
 *
 *     declare module "@automovie/interface" {
 *       interface IAutoMovieEnvironmentContents {
 *         archway: IArchwayContent; // its `type` is "archway"
 *       }
 *     }
 */
export interface IAutoMovieEnvironmentContents {
  /** A placed light emitter. */
  readonly light: IAutoMovieEnvironmentEmitter;

  /** A placed model object. */
  readonly object: IAutoMovieEnvironmentObject;

  /** A solid architectural or landscape mass. */
  readonly mass: IAutoMovieEnvironmentMass;

  /** A multi-level building with rooms, walls and openings. */
  readonly building: IAutoMovieEnvironmentBuilding;

  /** Furnishings placed inside a room or frame. */
  readonly furnishing: IAutoMovieEnvironmentFurnishing;

  /** Ground relief, water, paths and plantings. */
  readonly terrain: IAutoMovieEnvironmentTerrain;

  /** A guided carrier line, cars and stops. */
  readonly carrier: IAutoMovieEnvironmentCarrier;

  /** An enclosed interior region or vessel space. */
  readonly enclosed: IAutoMovieEnvironmentEnclosed;
}

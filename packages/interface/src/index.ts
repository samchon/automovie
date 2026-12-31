import type {
  IAutoMovieEnvironmentBuilding,
  IAutoMovieEnvironmentCarrier,
  IAutoMovieEnvironmentEmitter,
  IAutoMovieEnvironmentEnclosed,
  IAutoMovieEnvironmentFurnishing,
  IAutoMovieEnvironmentMass,
  IAutoMovieEnvironmentObject,
  IAutoMovieEnvironmentTerrain,
} from "./environment";

export type * from "./analysis";
export type * from "./architecture";
export type * from "./authoring";
export type * from "./buildup";
export type * from "./cinematics";
export type * from "./color";
export type * from "./compiler";
export type * from "./construction";
export type * from "./core";
export type * from "./entity";
export type * from "./environment";
export type * from "./errors";
export type * from "./export";
export type * from "./film";
export type * from "./fluid";
export type * from "./garment";
export type * from "./geometry";
export type * from "./harness";
export type * from "./human";
export type * from "./io";
export type * from "./material";
export type * from "./model";
export type * from "./motion";
export type * from "./part-model";
export type * from "./physics";
export type * from "./pose";
export type * from "./production";
export type * from "./recovery";
export type * from "./render";
export type * from "./rig";
export type * from "./scene";
export type * from "./skeleton";
export type * from "./soft";
export type * from "./staging";
export type * from "./typography";
export type * from "./validation";

/**
 * What each environment content kind carries, keyed by its `type` (#8827).
 *
 * Packages that register a kind through `AutoMovieCompiler.IProps.environmentKinds`
 * augment this interface at the package root. Authored entries and extensions
 * both read the same registry.
 *
 *     declare module "@automovie/interface" {
 *       interface IAutoMovieEnvironmentContents {
 *         readonly archway: IArchwayContent; // its `type` is "archway"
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

import type { IAutoMovieModelProducts } from "@automovie/interface";

/**
 * The products of one model that a rig is made of.
 *
 * Frames, points and solids are in model axes at rest, except where a product says
 * otherwise.
 */
export interface IModelSource extends Pick<
  IAutoMovieModelProducts,
  | "joints"
  | "solids"
  | "affordances"
  | "contacts"
  | "entity"
  | "restLinks"
  | "statedRig"
  | "masses"
  | "moments"
  | "unweighed"
  | "fixedParts"
  | "features"
  | "lines"
  | "beams"
  | "substances"
  | "frictions"
  | "yields"
  | "drag"
  | "outcome"
  | "restitution"
> {
  /** Id of the declaration. */
  readonly id: string;

  /** The wheels and belts it runs on, or `null` when it declares none. */
  readonly gear: IAutoMovieModelProducts["runningGear"] | null;
}

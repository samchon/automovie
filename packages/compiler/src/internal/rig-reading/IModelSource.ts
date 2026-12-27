import type { IAutoMovieGeometryPartCompiled } from "@automovie/geometry";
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
  | "statedRig"
  | "masses"
  | "moments"
  | "unweighed"
  | "fills"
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

  /** Declared coaxial rolling bands keyed by public band name, when authored on a part-model. */
  readonly bands?: Readonly<Record<string, IAutoMovieGeometryPartCompiled.IBand>>;
}

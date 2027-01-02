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

  /**
   * What the coordinate of a joint is called where the model rests, by joint, in degrees or metres. The
   * products count from the rest, and what the declaration states for its rig counts from its own zero.
   * Absent, both are one.
   */
  readonly homes?: Readonly<Record<string, number>>;

  /** Public part sites declare their surfaces independently of the colliders. */
  readonly partSites?: IAutoMovieGeometryPartCompiled["sites"];

  /** Declared coaxial rolling bands keyed by public band name, when authored on a part-model. */
  readonly bands?: Readonly<Record<string, IAutoMovieGeometryPartCompiled.IBand>>;

  /** Changing solid descriptors from leaf forms with `follows`, keyed by owning link. */
  readonly forms?: readonly IAutoMovieGeometryPartCompiled.IForm[];

  /**
   * True when the compiled model omitted mass/inertia tables (pure geometric rig projection).
   * Links receive `mass: null` without running inertia aggregation or fill weighing.
   */
  readonly omitMass?: boolean;
}

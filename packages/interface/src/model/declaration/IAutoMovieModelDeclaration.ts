import type { IAutoMovieImage } from "../../material/IAutoMovieImage";
import type { IAutoMovieModelAnchor } from "./IAutoMovieModelAnchor";
import type { IAutoMovieModelBend } from "./IAutoMovieModelBend";
import type { IAutoMovieModelConnection } from "./IAutoMovieModelConnection";
import type { IAutoMovieModelDimensions } from "./IAutoMovieModelDimensions";
import type { IAutoMovieModelElement } from "./IAutoMovieModelElement";
import type { IAutoMovieModelEntity } from "./IAutoMovieModelEntity";
import type { IAutoMovieModelFragment } from "./IAutoMovieModelFragment";
import type { IAutoMovieModelJoint } from "./IAutoMovieModelJoint";
import type { IAutoMovieModelLine } from "./IAutoMovieModelLine";
import type { IAutoMovieModelPhysics } from "./IAutoMovieModelPhysics";
import type { IAutoMovieModelRepeat } from "./IAutoMovieModelRepeat";
import type { IAutoMovieModelSite } from "./IAutoMovieModelSite";

/**
 * Everything a family states about one model, as plain data. The model compiler
 * computes the geometry, placement, mass, contact frames and posed model from
 * it.
 *
 * Declare parts in their own frames and place them by connections. Compute only
 * the family's own dimensions, then pass them as values.
 *
 * @template Id The model's joint and site ids.
 * @template Dimension The family's dimensions.
 */
export interface IAutoMovieModelDeclaration<
  Id extends string = string,
  Dimension extends string = string,
> {
  /** Model id, unique in a scene; the family's name when absent. */
  id?: string | undefined;

  /** Readable name, such as `dining chair`. */
  name: string;

  /** The decided dimensions and choices the declaration was written from. */
  dimensions: IAutoMovieModelDimensions<Dimension, object>;

  /**
   * Dimensions the family derived from the decided ones by its own formulas, in
   * their declared units. Each replaces the recorded value.
   */
  derived?: Readonly<Partial<Record<Dimension, number>>>;

  /** The parts, in the order the model lists them. */
  parts: readonly IAutoMovieModelElement[];

  /**
   * The images the parts' `texture` cites, carried with the model. Absent and
   * empty both mean no part is textured.
   */
  images?: readonly IAutoMovieImage[];

  /**
   * Parts that stand many times along a course. The copies take the place of the
   * first part repeated, one whole copy after another.
   */
  repeats?: readonly IAutoMovieModelRepeat[];

  /**
   * Stands the model on the floor: its parts are placed as declared, then all are
   * raised or lowered together until the lowest point lies at zero. Joints and
   * sites on the model's own frame read the floor. No model with a `skin` takes
   * it.
   */
  stands?: boolean;

  /**
   * The place that comes to lie over the model's origin, as the middle between
   * two bars set by a distance along a slope: its parts are placed as declared,
   * then all are moved together and level. Joints and sites on the model's own
   * frame read the moved origin. No model with a `skin` takes it.
   */
  origin?: IAutoMovieModelAnchor;

  /** How the parts meet. */
  connections?: readonly IAutoMovieModelConnection[];

  /** The joints at rest. */
  joints?: readonly IAutoMovieModelJoint<Id>[];

  /** The bars that bend as links on hinges. */
  bends?: readonly IAutoMovieModelBend[];

  /** The contact sites. */
  sites?: readonly IAutoMovieModelSite<Id>[];

  /** What motion laws read of a body that moves itself, such as an animal. */
  entity?: IAutoMovieModelEntity;

  /** The taut lines between moving parts. */
  lines?: readonly IAutoMovieModelLine[];

  /** The parts a hit breaks off. */
  fragments?: readonly IAutoMovieModelFragment[];

  /** Mass, material and contact data, or `null` for a drawn-only model. */
  physics: IAutoMovieModelPhysics | null;
}

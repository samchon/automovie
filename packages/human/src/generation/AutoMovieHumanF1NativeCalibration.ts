import type {
  AutoMovieVector2Tuple,
  AutoMovieVector3Tuple,
  IAutoMovieHumanF1,
  IAutoMovieHumanNativeProjectionPath,
  IAutoMovieViewAxis,
  IAutoMovieViewPart,
} from "@automovie/interface";

import * as implementation from "../internal/calibration/humanF1NativeCalibration";
import type { IFields, ISize } from "../internal/calibration/humanF1NativeCalibration";

/**
 * F1's native calibration: the calipers of her stored families at the
 * measurement sites, one endpoint projection metric and the directional
 * interpolation rules between sites. Every site station comes from the one site
 * owner (`AutoMovieHumanF1NativeSites`), which reads each by its published
 * definition; this module holds no station of its own.
 */
export namespace AutoMovieHumanF1NativeCalibration {
  /**
   * Fields and their one source-bound physical projection calibration for this
   * invocation.
   */
  export interface IReference {
    /**
     * Qualified source fields, with projection measured from the original
     * endpoint metric.
     */
    fields: IFields;
    /** Same immutable-original owner shared by every full/tape candidate. */
    projectionOwner: IAutoMovieHumanNativeProjectionPath.IProjectionOwner;
  }

  /**
   * The trunk wall's caliper sites on the trunk path, mm, from the site owner
   * (`AutoMovieHumanF1NativeSites`): ISO 8559-1 5.3.13 hip level, ANSUR II
   * omphalion, ISO 8559-1 5.3.8 under bust and 5.3.4 bust point levels, and the
   * provisional neck (5.3.2, thyroid unreadable) and head sites. The field
   * names are the native inputs'
   * (`AutoMovieHumanF1NativeFieldTypes.IFields.wall`).
   */
  export const WALL = implementation.WALL;

  /**
   * The arm's caliper sites on its path, mm, from the site owner: mid upper
   * arm, elbow, maximum forearm girth and wrist over stylion.
   */
  export const ARM = implementation.ARM;

  /**
   * The leg's caliper sites on its path, mm, from the site owner: knee joint
   * centre, widest calf and least ankle girth.
   */
  export const LEG = implementation.LEG;

  /**
   * Root caliper offsets past each child's first knot, mm: where its band
   * lands, from the rails' single owner.
   */
  export const RAIL = implementation.RAIL;

  /**
   * The hand's and the foot's caliper sites, mm on the hand and leg paths,
   * from the site owner: the metacarpal heads' level (ISO 7250-1 6.3.3, ANSUR
   * hand circumference at metacarpale) and the ball of the foot (ANSUR II ball
   * of foot circumference).
   */
  export const EXTREMITIES = implementation.EXTREMITIES;

  /**
   * Endpoint-flat quintic blend on normalized position, held at zero/one
   * outside its interval.
   */
  export function smooth(t: number): number {
    return implementation.smooth(t);
  }

  /**
   * Independent dimensionless depth/breadth ratios; the caller owns positive
   * input admission.
   */
  export function ratio(a: ISize, b: ISize): AutoMovieVector2Tuple {
    return implementation.ratio(a, b);
  }

  /**
   * Exact zero-edit identity, preserving the native law's unchanged-control
   * branch.
   */
  export function same(a: ISize, b: ISize): boolean {
    return implementation.same(a, b);
  }

  /**
   * A fixed translation of an original datum-defined path; directions and
   * total2 are retained.
   */
  export function translated(
    axis: IAutoMovieViewAxis.IAxis,
    delta: AutoMovieVector3Tuple,
  ): IAutoMovieViewAxis.IAxis {
    return implementation.translated(axis, delta);
  }

  /**
   * F1's qualified input calibration from the accepted generating controls.
   *
   * @evidence contracts/development/implementation.md#principled-implementation Current complete conic calipers are read at the site owner's stations, each by its published definition; supplied synthetic support separation is read from the resolved femur/pelvis frames, without a clinical regression.
   * @evidence contracts/development/implementation.md#clear-and-simple-structure One calibration supplies the same field records used by the forward law and its diagnostic perturbations.
   * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts These are P calibration fields and are explicitly not a reference observation, survey target or verified HJC measurement.
   * @evidence contracts/development/common.md#meaningful-documentation Names the site owner and held skeletal inputs of IFields.
   * @evidence contracts/development/implementation.md#efficient-algorithms Bounded named-site reads prepare the actual current scalar prior and control calipers; no loft or skin is built.
   * @evidence contracts/development/implementation.md#reuse-equivalent-work Callers retain one calibration with their original-control invocation.
   * @evidence contracts/development/implementation.md#bound-retention-and-release-resources Owns only the bounded scalar field records returned to its caller.
   */
  export function reference(
    figure: IAutoMovieHumanF1.IAssembly,
    originals: ReadonlyMap<string, IAutoMovieViewPart>,
  ): IFields {
    return implementation.reference(figure, originals);
  }

  /**
   * Prepare calipers and their source-bound projection owner; its endpoint
   * Point0/axis2 counts stay separate from caliper attempts.
   */
  export function readReference(
    figure: IAutoMovieHumanF1.IAssembly,
    originals: ReadonlyMap<string, IAutoMovieViewPart>,
    onRead?: () => void,
  ): IReference {
    return implementation.readReference(figure, originals, onRead);
  }
}

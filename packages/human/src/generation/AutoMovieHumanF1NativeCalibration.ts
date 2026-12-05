import type { AutoMovieVector2Tuple, AutoMovieVector3Tuple, IAutoMovieHumanF1, IAutoMovieHumanF1NativeLaw, IAutoMovieHumanNativeProjectionPath, IAutoMovieViewAxis, IAutoMovieViewPart } from "@automovie/interface";

import { HUMAN_F1_NATIVE_CALIBRATION_ARM } from "../internal/calibration/f1-native-calibration/HUMAN_F1_NATIVE_CALIBRATION_ARM";
import { HUMAN_F1_NATIVE_CALIBRATION_EXTREMITIES } from "../internal/calibration/f1-native-calibration/HUMAN_F1_NATIVE_CALIBRATION_EXTREMITIES";
import { HUMAN_F1_NATIVE_CALIBRATION_LEG } from "../internal/calibration/f1-native-calibration/HUMAN_F1_NATIVE_CALIBRATION_LEG";
import { HUMAN_F1_NATIVE_CALIBRATION_RAIL } from "../internal/calibration/f1-native-calibration/HUMAN_F1_NATIVE_CALIBRATION_RAIL";
import { HUMAN_F1_NATIVE_CALIBRATION_WALL } from "../internal/calibration/f1-native-calibration/HUMAN_F1_NATIVE_CALIBRATION_WALL";
import { humanF1NativeCalibrationRatio } from "../internal/calibration/f1-native-calibration/humanF1NativeCalibrationRatio";
import { humanF1NativeCalibrationReadReference } from "../internal/calibration/f1-native-calibration/humanF1NativeCalibrationReadReference";
import { humanF1NativeCalibrationReference } from "../internal/calibration/f1-native-calibration/humanF1NativeCalibrationReference";
import { humanF1NativeCalibrationSame } from "../internal/calibration/f1-native-calibration/humanF1NativeCalibrationSame";
import { humanF1NativeCalibrationTranslated } from "../internal/calibration/f1-native-calibration/humanF1NativeCalibrationTranslated";
import { humanNativeScaleProfileSmooth } from "../internal/shape-curves/native-scale-profile/humanNativeScaleProfileSmooth";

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
    fields: IAutoMovieHumanF1NativeLaw.IFields;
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
  export const WALL = HUMAN_F1_NATIVE_CALIBRATION_WALL;

  /**
   * The arm's caliper sites on its path, mm, from the site owner: mid upper
   * arm, elbow, maximum forearm girth and wrist over stylion.
   */
  export const ARM = HUMAN_F1_NATIVE_CALIBRATION_ARM;

  /**
   * The leg's caliper sites on its path, mm, from the site owner: knee joint
   * centre, widest calf and least ankle girth.
   */
  export const LEG = HUMAN_F1_NATIVE_CALIBRATION_LEG;

  /**
   * Root caliper offsets past each child's first knot, mm: where its band
   * lands, from the rails' single owner.
   */
  export const RAIL = HUMAN_F1_NATIVE_CALIBRATION_RAIL;

  /**
   * The hand's and the foot's caliper sites, mm on the hand and leg paths,
   * from the site owner: the metacarpal heads' level (ISO 7250-1 6.3.3, ANSUR
   * hand circumference at metacarpale) and the ball of the foot (ANSUR II ball
   * of foot circumference).
   */
  export const EXTREMITIES = HUMAN_F1_NATIVE_CALIBRATION_EXTREMITIES;

  /**
   * Endpoint-flat quintic blend on normalized position, held at zero/one
   * outside its interval.
   */
  export function smooth(t: number): number {
    return humanNativeScaleProfileSmooth(t);
  }

  /**
   * Independent dimensionless depth/breadth ratios; the caller owns positive
   * input admission.
   */
  export function ratio(a: IAutoMovieHumanF1NativeLaw.ISize, b: IAutoMovieHumanF1NativeLaw.ISize): AutoMovieVector2Tuple {
    return humanF1NativeCalibrationRatio(a, b);
  }

  /**
   * Exact zero-edit identity, preserving the native law's unchanged-control
   * branch.
   */
  export function same(a: IAutoMovieHumanF1NativeLaw.ISize, b: IAutoMovieHumanF1NativeLaw.ISize): boolean {
    return humanF1NativeCalibrationSame(a, b);
  }

  /**
   * A fixed translation of an original datum-defined path; directions and
   * total2 are retained.
   */
  export function translated(
    axis: IAutoMovieViewAxis.IAxis,
    delta: AutoMovieVector3Tuple,
  ): IAutoMovieViewAxis.IAxis {
    return humanF1NativeCalibrationTranslated(axis, delta);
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
  ): IAutoMovieHumanF1NativeLaw.IFields {
    return humanF1NativeCalibrationReference(figure, originals);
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
    return humanF1NativeCalibrationReadReference(figure, originals, onRead);
  }
}

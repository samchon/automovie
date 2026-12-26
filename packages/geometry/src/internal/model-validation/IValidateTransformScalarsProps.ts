import type { IAutoMovieTransform } from "@automovie/interface";

import type { IViolationAppendRotationSink } from "../validation-diagnostics/IViolationAppendRotationSink";

/**
 * Inputs to `validateTransformScalars`, independently reporting out-of-domain
 * translation, rotation and scale fields.
 */
export interface IValidateTransformScalarsProps {
  /** TRS value with translation, rotation and scale fields. */
  transform: IAutoMovieTransform;

  /**
   * Location prefix to which ".translation", ".rotation", ".scale" and
   * component suffixes are appended literally.
   */
  path: string;

  /**
   * Human-readable subject used in correction text; not an identifier lookup
   * or validation rule.
   */
  label: string;

  /**
   * Borrowed mutable finding sink; its items array and push/unitQuaternion
   * methods receive synchronous appends, and thrown errors propagate.
   */
  collector: IViolationAppendRotationSink;
}

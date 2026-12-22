/**
 * Optional constraints for certified shell-point keyframe stripping.
 *
 * Source: `nfrechette/acl@8cd67970a1` (MIT),
 * `includes/acl/compression/impl/keyframe_stripping.h:40-130`.
 */
export interface IShellKeyframeStripOptions {
  /**
   * Sample indices that must never be removed (for example seam boundaries or
   * contact onset frames). Endpoints `0` and `times.length - 1` are always
   * retained automatically.
   */
  readonly pinnedIndices?: readonly number[];
}

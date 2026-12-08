/**
 * Spatial reach distances (mm) for anatomical dividing planes that partition
 * adjacent body parts (wrist, knuckle rows, interdigital webs, hip, crotch).
 *
 * Each reach bounds the neighborhood around its plane anchor within which
 * surface samples are classified as near vs. far.
 *
 * - `Source` / `Derived` / `ESTIMATE`: general parametric interface; concrete
 *   values belong in specimen presets until cross-subject anthropometric
 *   bounds are calibrated.
 */
export interface IHumanDivideReachParams {
  /**
   * Half-width reach (mm) around the wrist and metacarpophalangeal /
   * metatarsophalangeal row planes (must exceed the widest hand/foot half-breadth).
   */
  readonly rowMm: number;

  /**
   * Half-width reach (mm) around each interdigital web plane between adjacent
   * knuckle midpoints (typically half of `rowMm`).
   */
  readonly webMm: number;

  /**
   * Reach (mm) around the horizontal hip dividing plane separating trunk and
   * leg surfaces.
   */
  readonly hipMm: number;

  /**
   * Reach (mm) around the midsagittal crotch dividing plane separating paired
   * left and right leg surfaces.
   */
  readonly crotchMm: number;
}

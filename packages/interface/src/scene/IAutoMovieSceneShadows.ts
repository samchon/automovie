/**
 * Scene-wide policy for physical-light shadow maps in beauty passes.
 */
export interface IAutoMovieSceneShadows {
  /** Whether shadow maps are rendered in beauty passes. */
  enabled: boolean;

  /**
   * How the shadow maps are read.
   *
   * - `"pcf"`: a small, even blur of every edge.
   * - `"vsm"`: a wide, even blur, for directional and spot lights only; an
   *   enabled shadow-casting point or area light is refused before rendering.
   * - `"soft"`: an edge as wide as the light's source makes it
   *   ({@link IAutoMovieLightShadow.sourceSize}), sharp where the caster touches
   *   and wider with the distance behind it, for every light that casts one. It
   *   reads each map about ten times as often as `"pcf"`.
   */
  type: "pcf" | "vsm" | "soft";
}

/** An enabled back-stop sphere behind a skinned position. */
export interface ISoftBodySkinBackStop {
  /** The sphere radius, metres. */
  radius: number;

  /** The centre's distance behind the skinned position, metres. */
  reach: number;

  /** The squared radius. */
  squared: number;
}

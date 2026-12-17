/** A joint's measured included angles, degrees, on the side its flexion closes. */
export interface IQuadrupedIncludedAngles {
  /** The side of the limb the flexion closes: its front or its back. */
  side: "cranial" | "caudal";

  /** The least included angle, full flexion. */
  flexion: number;

  /** The greatest included angle, full extension; absent when unmeasured. */
  extension?: number;
}

import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * The axes about which the three clinical angles of a joint turn, in the frame of its bone at
 * rest. They are square to each other.
 */
export interface IHumanJointAxes {
  /** Axis of flexion, the sagittal hinge. */
  flexion: IAutoMovieVector3;

  /** Axis of abduction, the frontal hinge. */
  abduction: IAutoMovieVector3;

  /** Axis of the twist, along the bone. */
  twist: IAutoMovieVector3;

  /**
   * Where the twist happens. `proximal` turns before the swing, as between the first two
   * vertebrae of the neck: twist, abduction, flexion. `distal` turns beyond it, as the forearm
   * does: abduction, flexion, twist. Absent, it is `proximal`.
   */
  twistPlacement?: "proximal" | "distal";

  /**
   * The order that the ISB recommends for the hip and the knee, from the parent to the child. It
   * goes before `twistPlacement`.
   *
   * @see https://www.isbweb.org/standards/hip.pdf
   */
  rotationOrder?: "flexion-abduction-twist";
}

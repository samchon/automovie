import type { IAutoMovieMotionMovementClothFollow } from "@automovie/interface";

/** Declares how a worn garment moves with its wearer. */
export namespace AutoMovieMotionGarmentPose {
  /**
   * Hang cloth from a moving body: a skirt on its band, a cape on its shoulders.
   *
   * @param props The garment, with its attachments as anchors, and the wearer.
   * @returns The cloth's movement.
   */
  export function follow(
    props: Omit<IAutoMovieMotionMovementClothFollow, "type">,
  ): IAutoMovieMotionMovementClothFollow {
    return { type: "clothFollow", ...props };
  }
}

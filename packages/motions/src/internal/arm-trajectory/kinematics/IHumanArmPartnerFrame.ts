import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanArmGeometry,
} from "@automovie/interface";

/** Displayed contact witnesses indexed by the frame's external part number. */
export interface IHumanArmPartnerFrame extends IAutoMovieMotionHumanArmGeometry.IFrame {
  uncompressed?: ReadonlyMap<number, ReadonlySet<AutoMovieHumanoidBone>>;
}
